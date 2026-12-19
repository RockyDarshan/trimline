import { LEVER_ORDER, ALREADY_EFFICIENT_PCT, SAVINGS_HIGH_MONTHLY, SAVINGS_LOW_MONTHLY } from '@/data/assumptions';
import { PRICING_VERSION } from '@/data/models';
import {
  LEVERS,
  type LeverName,
  type LeverStep,
  type LineResult,
  type Report,
  type Verdict,
} from '@/types/report';
import type { WorkloadLine } from '@/types/workload';
import { applyBatch, applyCaching, applyCommitted, applyDowngrade, applyRouting, type LeverFn } from './levers';
import { effectiveLine, getModel, planCost, primaryModelId, singleModelPlan, type Plan } from './pricing';
import { buildReason, topOptions } from './recommend';

/**
 * Orchestrates the five levers in LEVER_ORDER (see data/assumptions.ts for why that order).
 * Money is only ever computed by planCost(); this file just prices the plan before and after
 * each lever and records the difference. Same input -> same output; no I/O, no LLM.
 */

const LEVER_FUNCTIONS: Record<LeverName, LeverFn> = {
  downgrade: applyDowngrade,
  routing: applyRouting,
  caching: applyCaching,
  batch: applyBatch,
  committed: applyCommitted,
};

export function analyzeLine(input: WorkloadLine): LineResult {
  const line = effectiveLine(input);
  let plan: Plan = singleModelPlan(line.modelId);
  const baselineMonthly = planCost(line, plan);

  const steps: LeverStep[] = [];
  let cost = baselineMonthly;
  let recommendedModelId = line.modelId;

  for (const lever of LEVER_ORDER) {
    const outcome = LEVER_FUNCTIONS[lever](line, plan);
    const costAfter = planCost(line, outcome.plan);
    steps.push({
      lever,
      applied: outcome.applied,
      costBefore: cost,
      costAfter,
      savings: cost - costAfter,
      note: outcome.note,
    });
    plan = outcome.plan;
    cost = costAfter;
    if (lever === 'downgrade') recommendedModelId = primaryModelId(plan);
  }

  const routed = plan.allocations[1];
  const routedModelId = routed?.modelId ?? null;
  const routedShare = routed?.share ?? 0;

  return {
    lineId: line.id,
    baselineMonthly,
    optimizedMonthly: cost,
    steps,
    recommendedModelId,
    routedModelId,
    routedShare,
    topOptions: topOptions(line),
    reason: buildReason(line, steps, recommendedModelId, routedModelId, routedShare),
  };
}

/**
 * Verdict is decided on savings EXCLUDING the committed lever. Meterline's flat 20% would
 * otherwise make every setup look improvable and "already efficient" could never trigger.
 */
export function decideVerdict(currentMonthly: number, savingsExCommitted: number): Verdict {
  if (currentMonthly <= 0) return 'already_efficient';
  if (savingsExCommitted / currentMonthly < ALREADY_EFFICIENT_PCT) return 'already_efficient';
  if (savingsExCommitted < SAVINGS_LOW_MONTHLY) return 'low_savings';
  if (savingsExCommitted >= SAVINGS_HIGH_MONTHLY) return 'high_savings';
  return 'moderate';
}

export function analyzeWorkload(lines: WorkloadLine[], meta: { id: string; createdAt: string }): Report {
  const results = lines.map(analyzeLine);

  const byLever = Object.fromEntries(LEVERS.map((l) => [l, 0])) as Record<LeverName, number>;
  for (const r of results) for (const s of r.steps) byLever[s.lever] += s.savings;

  const currentMonthly = results.reduce((sum, r) => sum + r.baselineMonthly, 0);
  const optimizedMonthly = results.reduce((sum, r) => sum + r.optimizedMonthly, 0);
  const monthlySavings = currentMonthly - optimizedMonthly;
  const savingsExCommitted = monthlySavings - byLever.committed;

  const hasUnverifiedPrices = lines.some((line, i) => {
    const r = results[i];
    const ids = [line.modelId, r?.recommendedModelId, r?.routedModelId];
    return ids.some((id) => id && getModel(id).priceStatus === 'needs_recheck');
  });

  return {
    id: meta.id,
    createdAt: meta.createdAt,
    pricingVersion: PRICING_VERSION,
    lines: results,
    totals: {
      currentMonthly,
      optimizedMonthly,
      monthlySavings,
      annualSavings: monthlySavings * 12,
      byLever,
    },
    verdict: decideVerdict(currentMonthly, savingsExCommitted),
    hasUnverifiedPrices,
  };
}
