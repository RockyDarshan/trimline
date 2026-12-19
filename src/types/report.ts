import type { ModelId, Tier } from './models';
import type { WorkloadLine } from './workload';

export const LEVERS = ['downgrade', 'routing', 'caching', 'batch', 'committed'] as const;
export type LeverName = (typeof LEVERS)[number];

/** One lever applied to one line. Steps chain: each costBefore equals the previous costAfter. */
export interface LeverStep {
  lever: LeverName;
  applied: boolean;
  costBefore: number;
  costAfter: number;
  savings: number; // costBefore - costAfter, never negative
  note: string; // template string, no LLM
}

export interface ModelOption {
  modelId: ModelId;
  tier: Tier;
  monthlyCost: number; // list price with caching and batch applied (same assumptions as the engine), before routing and the committed discount
  tradeoff: string;
}

export interface LineResult {
  lineId: string;
  baselineMonthly: number;
  optimizedMonthly: number;
  steps: LeverStep[]; // always 5, in LEVERS order
  recommendedModelId: ModelId;
  routedModelId: ModelId | null;
  routedShare: number;
  topOptions: ModelOption[]; // up to 3
  reason: string; // one sentence
}

export type Verdict = 'high_savings' | 'moderate' | 'low_savings' | 'already_efficient';

export interface Report {
  id: string;
  createdAt: string; // ISO
  pricingVersion: string; // e.g. '2026-12-15'
  lines: LineResult[];
  totals: {
    currentMonthly: number;
    optimizedMonthly: number;
    monthlySavings: number;
    annualSavings: number;
    byLever: Record<LeverName, number>;
  };
  /** Decided on savings excluding the committed-capacity lever. */
  verdict: Verdict;
  /** True if any model used was flagged needs_recheck. Shown as a caveat on the page. */
  hasUnverifiedPrices: boolean;
}

/** What is saved per report and shown on the public page. Contains no email or company name. */
export interface StoredReport {
  report: Report;
  lines: WorkloadLine[];
}
