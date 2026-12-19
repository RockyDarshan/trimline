import { MODELS } from '@/data/models';
import { QUALITY_LABELS, TASK_LABELS } from '@/data/labels';
import {
  CACHE_HIT_RATE,
  COMMITTED_DISCOUNT,
  REQUIRED_TIER,
  ROUTING_EASY_SHARE,
} from '@/data/assumptions';
import { TIER_RANK } from '@/types/models';
import type { WorkloadLine } from '@/types/workload';
import { int, pct, pctSaved } from './format';
import {
  cacheMinTokens,
  effectiveCost,
  getModel,
  listCost,
  meetsRequirement,
  primaryModelId,
  tierOf,
  type Plan,
} from './pricing';

/**
 * The five levers. Each is a pure function: (line, plan) -> new plan + a plain-English note.
 * A lever never computes money; the engine prices the plan before and after (see pricing.ts).
 * A lever only reports applied=true if it changes the plan, and it only changes the plan
 * when the new plan is strictly cheaper, so no lever can ever show a negative saving.
 */

export interface LeverOutcome {
  plan: Plan;
  applied: boolean;
  note: string;
}
export type LeverFn = (line: WorkloadLine, plan: Plan) => LeverOutcome;

const EPS = 1e-9;

// ---------------------------------------------------------------- 1. Downgrade
/** Cheapest model that meets the quality requirement, judged on cost after caching and batch. */
export const applyDowngrade: LeverFn = (line, plan) => {
  const current = primaryModelId(plan);
  const cur = getModel(current);
  const curList = listCost(line, current);
  const curEff = effectiveCost(line, current);

  const best = MODELS.filter((m) => m.id !== current && meetsRequirement(m.id, line.task, line.quality))
    .map((m) => ({ id: m.id, list: listCost(line, m.id), eff: effectiveCost(line, m.id) }))
    // Both must be cheaper: never recommend a price increase, and never a model that loses once caching/batch are on.
    .filter((c) => c.list < curList - EPS && c.eff < curEff - EPS)
    .sort((a, b) => a.eff - b.eff || a.list - b.list || a.id.localeCompare(b.id))[0];

  if (!best) {
    const note = meetsRequirement(current, line.task, line.quality)
      ? `${cur.name} is already the cheapest model that meets "${QUALITY_LABELS[line.quality]}" for ${TASK_LABELS[line.task]}.`
      : `${cur.name} is rated below the "${QUALITY_LABELS[line.quality]}" tier for ${TASK_LABELS[line.task]}, and no cheaper model qualifies. Trimline never recommends a price increase.`;
    return { plan, applied: false, note };
  }

  const target = getModel(best.id);
  const cheaperBy = 1 - best.list / curList;
  return {
    plan: { ...plan, allocations: [{ modelId: best.id, share: 1 }] },
    applied: true,
    note: `Switch to ${target.name}: rated ${tierOf(best.id, line.task)} for ${TASK_LABELS[line.task]}, which meets "${QUALITY_LABELS[line.quality]}", and ${pctSaved(cheaperBy)} cheaper at list price.`,
  };
};

// ---------------------------------------------------------------- 2. Routing
/**
 * Send a share of easy requests to the cheapest model one tier BELOW the requirement,
 * keep the rest on the downgrade target. Share comes from ROUTING_EASY_SHARE.
 */
export const applyRouting: LeverFn = (line, plan) => {
  const share = ROUTING_EASY_SHARE[line.quality];
  const main = primaryModelId(plan);
  if (share === 0) {
    return {
      plan,
      applied: false,
      note: `Traffic marked "${QUALITY_LABELS[line.quality]}" is not routed to a lower tier. If a cheaper model at your tier existed, the downgrade step already chose it.`,
    };
  }

  // One tier below the requirement, but never below 'efficient': 'basic' means we have no
  // published score for the model, and Trimline does not route traffic to a model it cannot cite.
  const minRank = Math.max(TIER_RANK.efficient, TIER_RANK[REQUIRED_TIER[line.quality]] - 1);
  const mainList = listCost(line, main);
  const mainEff = effectiveCost(line, main);
  const easy = MODELS.filter((m) => m.id !== main && TIER_RANK[tierOf(m.id, line.task)] >= minRank)
    .map((m) => ({ id: m.id, list: listCost(line, m.id), eff: effectiveCost(line, m.id) }))
    .filter((c) => c.list < mainList - EPS && c.eff < mainEff - EPS)
    .sort((a, b) => a.eff - b.eff || a.list - b.list || a.id.localeCompare(b.id))[0];

  if (!easy) {
    return { plan, applied: false, note: `No cheaper model is rated one tier below your requirement for ${TASK_LABELS[line.task]}, so there is nothing to route to.` };
  }
  const easyModel = getModel(easy.id);
  return {
    plan: {
      ...plan,
      allocations: [
        { modelId: main, share: 1 - share },
        { modelId: easy.id, share },
      ],
    },
    applied: true,
    note: `Route ${pct(share)} of easy requests to ${easyModel.name} and keep ${pct(1 - share)} on ${getModel(main).name}. The ${pct(share)} split is an assumption; measure it on your own traffic.`,
  };
};

// ---------------------------------------------------------------- 3. Prompt caching
export const applyCaching: LeverFn = (line, plan) => {
  const prefixTokens = Math.round(line.avgInputTokens * line.repeatedPrefixShare);
  const models = plan.allocations.map((a) => getModel(a.modelId));
  const supporting = models.filter((m) => m.cache.supported);

  if (line.repeatedPrefixShare === 0) {
    return { plan, applied: false, note: 'No repeated prefix reported, so there is nothing to cache.' };
  }
  if (supporting.length === 0) {
    return { plan, applied: false, note: `${models[0]?.name ?? 'This model'} has no prompt caching.` };
  }
  if (!supporting.some((m) => prefixTokens >= cacheMinTokens(m))) {
    const need = Math.min(...supporting.map(cacheMinTokens));
    return {
      plan,
      applied: false,
      note: `The repeated prefix (~${int(prefixTokens)} tokens) is under the ${int(need)}-token minimum this model needs for caching.`,
    };
  }
  return {
    plan: { ...plan, caching: true },
    applied: true,
    note: `Cache the ~${int(prefixTokens)}-token repeated prefix, assuming ${pct(CACHE_HIT_RATE)} of requests hit the cache. Priced on the model(s) chosen above, not the one you replaced.`,
  };
};

// ---------------------------------------------------------------- 4. Batch
export const applyBatch: LeverFn = (line, plan) => {
  if (line.batchableShare === 0) {
    return { plan, applied: false, note: 'No traffic reported as able to wait 24 hours.' };
  }
  const anySupported = plan.allocations.some((a) => getModel(a.modelId).batch.supported);
  if (!anySupported) {
    return { plan, applied: false, note: `${getModel(primaryModelId(plan)).name} has no batch API.` };
  }
  return {
    plan: { ...plan, batch: true },
    applied: true,
    note: `Run the ${pct(line.batchableShare)} of requests that can wait 24 hours through the provider batch API, on top of any caching above.`,
  };
};

// ---------------------------------------------------------------- 5. Committed capacity (Meterline)
export const applyCommitted: LeverFn = (_line, plan) => ({
  plan: { ...plan, committed: true },
  applied: true,
  note: `Meterline committed capacity: a flat ${pct(COMMITTED_DISCOUNT)} off list price on the optimised spend (stated assumption).`,
});
