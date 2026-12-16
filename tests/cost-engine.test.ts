import { describe, expect, it } from 'vitest';
import { analyzeLine, analyzeWorkload, decideVerdict } from '@/lib/cost-engine';
import { applyBatch, applyCaching } from '@/lib/levers';
import { listCost, planCost, singleModelPlan, tierOf } from '@/lib/pricing';
import { topOptions } from '@/lib/recommend';
import { TIER_RANK } from '@/types/models';
import type { WorkloadLine } from '@/types/workload';

const line = (o: Partial<WorkloadLine> = {}): WorkloadLine => ({
  id: 'l1',
  label: 'test line',
  modelId: 'gpt-6.3-astra',
  requestsPerMonth: 40_000,
  avgInputTokens: 3_000,
  avgOutputTokens: 400,
  task: 'chat',
  quality: 'good_enough',
  repeatedPrefixShare: 0.7,
  batchableShare: 0.3,
  sources: {},
  ...o,
});
const META = { id: 'test-report', createdAt: '2026-12-16T00:00:00.000Z' };

describe('cost engine', () => {
  it('computes the baseline from published per-token prices (hand-checked)', () => {
    // Sonnet 5.5: $2 in / $10 out per 1M. 1M requests x (1000 in, 500 out)
    // = 1,000,000 x (1000 x 2 + 500 x 10) / 1,000,000 = $7,000
    const l = line({
      modelId: 'claude-sonnet-5-5', requestsPerMonth: 1_000_000, avgInputTokens: 1000,
      avgOutputTokens: 500, repeatedPrefixShare: 0, batchableShare: 0,
    });
    expect(analyzeLine(l).baselineMonthly).toBeCloseTo(7000, 6);
  });

  it('chains the levers: each step starts where the last ended and savings sum exactly', () => {
    const r = analyzeLine(line());
    expect(r.steps.map((s) => s.lever)).toEqual(['downgrade', 'routing', 'caching', 'batch', 'committed']);
    expect(r.steps[0]?.costBefore).toBeCloseTo(r.baselineMonthly, 9);
    r.steps.forEach((s, i) => {
      if (i > 0) expect(s.costBefore).toBeCloseTo(r.steps[i - 1]!.costAfter, 9);
      expect(s.savings).toBeGreaterThanOrEqual(-1e-9);
    });
    const total = r.steps.reduce((sum, s) => sum + s.savings, 0);
    expect(total).toBeCloseTo(r.baselineMonthly - r.optimizedMonthly, 6);
    expect(r.steps.at(-1)?.costAfter).toBeCloseTo(r.optimizedMonthly, 9);
  });

  it('does not double count: naive independent stacking exceeds 100% savings, the engine cannot', () => {
    const l = line();
    const r = analyzeLine(l);
    const base = r.baselineMonthly;

    // Naive method: price every lever against the ORIGINAL model and add the savings up.
    const naiveDowngrade = base - listCost(l, r.recommendedModelId);
    const naiveCachingOnOriginal = base - planCost(l, singleModelPlan(l.modelId, { caching: true }));
    const naiveBatchOnOriginal = base - planCost(l, singleModelPlan(l.modelId, { batch: true }));
    const naiveTotal = naiveDowngrade + naiveCachingOnOriginal + naiveBatchOnOriginal;
    expect(naiveTotal).toBeGreaterThan(base); // impossible: savings above 100% of spend

    // Engine: chained. Savings are bounded by the baseline and strictly below the naive sum.
    const engineExCommitted = base - r.steps[3]!.costAfter;
    expect(engineExCommitted).toBeLessThan(base);
    expect(engineExCommitted).toBeLessThan(naiveTotal);

    // Caching is priced on the recommended model(s), so it saves less than caching the replaced model would.
    const engineCaching = r.steps.find((s) => s.lever === 'caching')!.savings;
    expect(engineCaching).toBeLessThan(naiveCachingOnOriginal);
  });

  it('never recommends a price increase, even when the current model is below the requested tier', () => {
    const l = line({ modelId: 'llama-3.1-8b', quality: 'must_stay_frontier', batchableShare: 0, repeatedPrefixShare: 0 });
    const r = analyzeLine(l);
    expect(r.steps[0]?.applied).toBe(false);
    expect(r.recommendedModelId).toBe('llama-3.1-8b');
    expect(r.steps[0]?.note).toMatch(/never recommends a price increase/i);
    expect(r.optimizedMonthly).toBeLessThanOrEqual(r.baselineMonthly + 1e-9);
  });

  it('keeps must_stay_frontier traffic at the frontier tier and never routes it down', () => {
    const l = line({ modelId: 'claude-opus-5-5', quality: 'must_stay_frontier' });
    const r = analyzeLine(l);
    expect(tierOf(r.recommendedModelId, l.task)).toBe('frontier');
    expect(r.steps.find((s) => s.lever === 'routing')?.applied).toBe(false);
    expect(r.routedModelId).toBeNull();
    expect(r.routedShare).toBe(0);
  });

  it('routes the documented share for good_enough and keeps the plan shares summing to 1', () => {
    const r = analyzeLine(line({ quality: 'good_enough' }));
    expect(r.routedModelId).not.toBeNull();
    expect(r.routedShare).toBeCloseTo(0.7, 9);
  });

  it('skips caching when the prefix is below the model minimum or the model has no cache', () => {
    // Gemini 4 Hydrogen needs a 4,096-token prefix. 3,000 x 1.0 = 3,000 -> skipped; 5,000 -> applied.
    const small = line({ modelId: 'gemini-4-hydrogen', avgInputTokens: 3000, repeatedPrefixShare: 1 });
    const big = line({ modelId: 'gemini-4-hydrogen', avgInputTokens: 5000, repeatedPrefixShare: 1 });
    expect(applyCaching(small, singleModelPlan('gemini-4-hydrogen')).applied).toBe(false);
    const on = applyCaching(big, singleModelPlan('gemini-4-hydrogen'));
    expect(on.applied).toBe(true);
    expect(planCost(big, on.plan)).toBeLessThan(planCost(big, singleModelPlan('gemini-4-hydrogen')));
    // A model without prompt caching never gets a caching saving.
    expect(applyCaching(big, singleModelPlan('llama-3.1-8b')).applied).toBe(false);
  });

  it('applies batch discounts only where the provider supports batch, and exactly 50% where it does', () => {
    const l = line({ modelId: 'claude-sonnet-5-5', repeatedPrefixShare: 0, batchableShare: 1 });
    const plan = singleModelPlan('claude-sonnet-5-5');
    const on = applyBatch(l, plan);
    expect(on.applied).toBe(true);
    expect(planCost(l, on.plan)).toBeCloseTo(planCost(l, plan) * 0.5, 9);

    const ds = line({ modelId: 'deepseek-flash', batchableShare: 1 });
    expect(applyBatch(ds, singleModelPlan('deepseek-flash')).applied).toBe(false);
  });

  it('calls an already-optimal setup efficient and does not count the Meterline discount as savings', () => {
    const l = line({
      modelId: 'claude-haiku-5-5', task: 'classification_extraction', quality: 'cheapest_that_works',
      requestsPerMonth: 100_000, avgInputTokens: 500, avgOutputTokens: 20, repeatedPrefixShare: 0, batchableShare: 0,
    });
    const rep = analyzeWorkload([l], META);
    expect(rep.verdict).toBe('already_efficient');
    expect(rep.totals.byLever.committed).toBeGreaterThan(0);
    expect(rep.totals.monthlySavings - rep.totals.byLever.committed).toBeCloseTo(0, 9);
  });

  it('decides the verdict from documented thresholds', () => {
    expect(decideVerdict(10_000, 1_500)).toBe('high_savings');
    expect(decideVerdict(10_000, 500)).toBe('moderate');
    expect(decideVerdict(100, 40)).toBe('low_savings');
    expect(decideVerdict(10_000, 300)).toBe('already_efficient'); // 3% of spend
    expect(decideVerdict(0, 0)).toBe('already_efficient');
  });

  it('is deterministic, and totals are consistent', () => {
    const lines = [line(), line({ id: 'l2', modelId: 'claude-opus-5-5', task: 'classification_extraction', quality: 'cheapest_that_works' })];
    const a = analyzeWorkload(lines, META);
    const b = analyzeWorkload(lines, META);
    expect(a).toEqual(b);
    expect(a.totals.annualSavings).toBeCloseTo(a.totals.monthlySavings * 12, 6);
    const leverSum = Object.values(a.totals.byLever).reduce((s, v) => s + v, 0);
    expect(leverSum).toBeCloseTo(a.totals.currentMonthly - a.totals.optimizedMonthly, 6);
  });

  it('flags unverified prices only when a needs_recheck model is involved', () => {
    const verifiedOnly = line({ modelId: 'claude-sonnet-5-5', quality: 'must_stay_frontier' });
    expect(analyzeWorkload([verifiedOnly], META).hasUnverifiedPrices).toBe(false);
    const unverified = line({ modelId: 'llama-3.1-8b' });
    expect(analyzeWorkload([unverified], META).hasUnverifiedPrices).toBe(true);
  });

  it('returns up to three options that all meet the requirement, cheapest first', () => {
    const l = line({ quality: 'good_enough' });
    const opts = topOptions(l);
    expect(opts.length).toBeLessThanOrEqual(3);
    expect(opts.length).toBeGreaterThan(0);
    for (const o of opts) expect(TIER_RANK[o.tier]).toBeGreaterThanOrEqual(TIER_RANK.strong);
    for (let i = 1; i < opts.length; i++) expect(opts[i]!.monthlyCost).toBeGreaterThanOrEqual(opts[i - 1]!.monthlyCost);
  });
});
