import { describe, expect, it } from 'vitest';
import { analyzeLine } from '@/lib/cost-engine';
import { effectiveLine } from '@/lib/pricing';
import type { WorkloadLine } from '@/types/workload';

const line = (o: Partial<WorkloadLine> = {}): WorkloadLine => ({
  id: 'l1', label: 'x', modelId: 'claude-sonnet-5-5', requestsPerMonth: 100_000, avgInputTokens: 2000,
  avgOutputTokens: 400, task: 'chat', quality: 'good_enough', repeatedPrefixShare: 0.5, batchableShare: 0, sources: {}, ...o,
});

describe('retries and re-sent history (from the customer interview)', () => {
  it('changes nothing when both are 0 or missing', () => {
    const base = line();
    expect(effectiveLine(base)).toBe(base);
    expect(effectiveLine({ ...base, retryRate: 0, historyTokens: 0 })).toEqual({ ...base, retryRate: 0, historyTokens: 0 });
  });

  it('retries add requests: 50% retried means 1.5x the baseline', () => {
    const plain = analyzeLine(line()).baselineMonthly;
    const retried = analyzeLine(line({ retryRate: 0.5 })).baselineMonthly;
    expect(retried).toBeCloseTo(plain * 1.5, 6);
  });

  it('re-sent history adds input tokens but is not part of the cacheable prefix', () => {
    const e = effectiveLine(line({ historyTokens: 2000 }));
    expect(e.avgInputTokens).toBe(4000);
    expect(e.avgInputTokens * e.repeatedPrefixShare).toBeCloseTo(1000, 9); // prefix tokens unchanged (2000 x 0.5)
    const plain = analyzeLine(line()).baselineMonthly;
    expect(analyzeLine(line({ historyTokens: 2000 })).baselineMonthly).toBeGreaterThan(plain);
  });

  it('keeps the levers chained and non-negative when both are set', () => {
    const r = analyzeLine(line({ modelId: 'gpt-6.3-astra', retryRate: 0.3, historyTokens: 1500, batchableShare: 0.4 }));
    const total = r.steps.reduce((s, x) => s + x.savings, 0);
    expect(total).toBeCloseTo(r.baselineMonthly - r.optimizedMonthly, 6);
    for (const s of r.steps) expect(s.savings).toBeGreaterThanOrEqual(-1e-9);
  });
});
