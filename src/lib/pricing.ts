import { MODELS } from '@/data/models';
import { TIERS_BY_MODEL } from '@/data/tiers';
import {
  CACHE_HIT_RATE,
  CACHE_MIN_PREFIX_TOKENS,
  COMMITTED_DISCOUNT,
  REQUIRED_TIER,
} from '@/data/assumptions';
import { TIER_RANK, type ModelId, type ModelSpec, type Tier } from '@/types/models';
import type { QualityReq, TaskType, WorkloadLine } from '@/types/workload';

/**
 * Pure price math. No I/O, no LLM. Everything the engine knows about money is in this file.
 *
 * A Plan is the complete state of one workload line: which model(s) serve it and which
 * levers are switched on. cost(plan) is a pure function, so every lever's saving is simply
 * cost(before) - cost(after). That is what makes double counting impossible: there is no
 * per-lever arithmetic to add up, only one cost function evaluated at successive states.
 */

export interface Allocation {
  modelId: ModelId;
  /** Share of requests served by this model, 0..1. Shares in a plan sum to 1. */
  share: number;
}

export interface Plan {
  allocations: Allocation[];
  caching: boolean;
  batch: boolean;
  committed: boolean;
}

const BY_ID = new Map<ModelId, ModelSpec>(MODELS.map((m) => [m.id, m]));

export function getModel(id: ModelId): ModelSpec {
  const m = BY_ID.get(id);
  if (!m) throw new Error(`Unknown model: ${id}`);
  return m;
}

/** Smallest prefix (tokens) this model can cache. Falls back to the global assumption. */
export function cacheMinTokens(m: ModelSpec): number {
  return m.cache.minPrefixTokens ?? CACHE_MIN_PREFIX_TOKENS;
}

export function tierOf(id: ModelId, task: TaskType): Tier {
  return TIERS_BY_MODEL[id][task];
}

export function meetsRequirement(id: ModelId, task: TaskType, quality: QualityReq): boolean {
  return TIER_RANK[tierOf(id, task)] >= TIER_RANK[REQUIRED_TIER[quality]];
}

/** USD per request on one model, for either standard or batch processing. */
function perRequestCost(m: ModelSpec, line: WorkloadLine, caching: boolean, batch: boolean): number {
  const prefix = line.avgInputTokens * line.repeatedPrefixShare;
  const rest = line.avgInputTokens - prefix;
  const off = batch && m.batch.supported ? m.batch.discount : 0;
  const inPrice = m.inputPer1M * (1 - off);
  const outPrice = m.outputPer1M * (1 - off);

  let prefixCost = prefix * inPrice;

  const canCache =
    caching && m.cache.supported && m.cache.readPer1M !== null && prefix >= CACHE_MIN_PREFIX_TOKENS;
  if (canCache && m.cache.readPer1M !== null) {
    // In batch, a cache read only gets the batch discount if the provider stacks them.
    const readPrice = m.cache.readPer1M * (off > 0 && !m.batch.stacksWithCache ? 1 : 1 - off);
    // Cache misses pay the write price (or normal input where there is no separate write fee).
    const writePrice = (m.cache.writePer1M ?? m.inputPer1M) * (1 - off);
    const cached = prefix * (CACHE_HIT_RATE * readPrice + (1 - CACHE_HIT_RATE) * writePrice);
    // Never let caching make a line more expensive.
    prefixCost = Math.min(prefixCost, cached);
  }

  return (prefixCost + rest * inPrice + line.avgOutputTokens * outPrice) / 1_000_000;
}

/** Monthly USD for a line under a given plan. */
export function planCost(line: WorkloadLine, plan: Plan): number {
  let total = 0;
  for (const a of plan.allocations) {
    const m = getModel(a.modelId);
    const standard = perRequestCost(m, line, plan.caching, false);
    const batched = plan.batch ? Math.min(standard, perRequestCost(m, line, plan.caching, true)) : standard;
    const perRequest = (1 - line.batchableShare) * standard + line.batchableShare * batched;
    total += a.share * line.requestsPerMonth * perRequest;
  }
  return plan.committed ? total * (1 - COMMITTED_DISCOUNT) : total;
}

export function singleModelPlan(
  modelId: ModelId,
  flags: Partial<Pick<Plan, 'caching' | 'batch' | 'committed'>> = {},
): Plan {
  return { allocations: [{ modelId, share: 1 }], caching: false, batch: false, committed: false, ...flags };
}

/** Plain list-price cost of serving the whole line on one model. */
export function listCost(line: WorkloadLine, modelId: ModelId): number {
  return planCost(line, singleModelPlan(modelId));
}

/**
 * Cost of one model once the model-independent levers (caching, batch) are on.
 * Used to RANK candidates: a model with cheap cache reads can beat a lower list price.
 * The committed discount is flat, so it cannot change a ranking and is left out.
 */
export function effectiveCost(line: WorkloadLine, modelId: ModelId): number {
  return planCost(line, singleModelPlan(modelId, { caching: true, batch: true }));
}

/**
 * Applies the two inputs spreadsheets usually miss. Retries add requests; re-sent chat history adds
 * input tokens to every request (and is not part of the cacheable prefix). Everything downstream
 * (baseline, every lever, the comparison) is priced on this effective line, so levers stay consistent.
 */
export function effectiveLine(line: WorkloadLine): WorkloadLine {
  const retry = line.retryRate ?? 0;
  const history = line.historyTokens ?? 0;
  if (retry === 0 && history === 0) return line;
  const prefixTokens = line.avgInputTokens * line.repeatedPrefixShare;
  const input = line.avgInputTokens + history;
  return {
    ...line,
    requestsPerMonth: line.requestsPerMonth * (1 + retry),
    avgInputTokens: input,
    repeatedPrefixShare: input > 0 ? prefixTokens / input : 0,
  };
}

export function primaryModelId(plan: Plan): ModelId {
  const first = plan.allocations[0];
  if (!first) throw new Error('Plan has no allocations');
  return first.modelId;
}
