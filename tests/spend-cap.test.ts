import { describe, expect, it } from 'vitest';
import { HARD_CAP_USD, dailyCapMicro, memorySpendStore, utcDay } from '@/lib/spend-cap';
import { worstCaseCostMicro } from '@/lib/intake';

describe('daily spend cap', () => {
  it('never lets total spend pass the cap, even with 200 concurrent visitors', async () => {
    const store = memorySpendStore();
    const cap = dailyCapMicro('5');
    const each = worstCaseCostMicro('a'.repeat(1000));
    const results = await Promise.all(Array.from({ length: 10_000 }, () => store.tryReserve('2026-12-17', each, cap)));
    const accepted = results.filter(Boolean).length;
    expect(accepted * each).toBeLessThanOrEqual(cap);
    expect(store.peek('2026-12-17')).toBeLessThanOrEqual(cap);
    expect(accepted).toBeGreaterThan(0);
    expect(accepted).toBeLessThan(10_000); // the cap really did stop traffic
  });

  it('refunds unused reservation and resets on a new UTC day', async () => {
    const store = memorySpendStore();
    const cap = dailyCapMicro('5');
    expect(await store.tryReserve('2026-12-17', 1000, cap)).toBe(true);
    await store.adjust('2026-12-17', -700);
    expect(store.peek('2026-12-17')).toBe(300);
    await store.adjust('2026-12-17', -99_999);
    expect(store.peek('2026-12-17')).toBe(0); // never negative
    expect(await store.tryReserve('2026-12-17', cap, cap)).toBe(true);
    expect(await store.tryReserve('2026-12-17', 1, cap)).toBe(false); // today full
    expect(await store.tryReserve('2026-12-18', 1, cap)).toBe(true); // tomorrow fresh
    expect(utcDay(Date.UTC(2026, 11, 17, 23, 59))).toBe('2026-12-17');
    expect(utcDay(Date.UTC(2026, 11, 18, 0, 0))).toBe('2026-12-18');
  });

  it('clamps any configured cap to the $5 hard cap and ignores garbage', () => {
    expect(dailyCapMicro('2')).toBe(2_000_000);
    expect(dailyCapMicro('500')).toBe(HARD_CAP_USD * 1_000_000);
    expect(dailyCapMicro(undefined)).toBe(5_000_000);
    expect(dailyCapMicro('')).toBe(5_000_000);
    expect(dailyCapMicro('abc')).toBe(5_000_000);
    expect(dailyCapMicro('-3')).toBe(5_000_000);
  });

  it('refuses a single reservation larger than the whole cap', async () => {
    expect(await memorySpendStore().tryReserve('d', 6_000_000, 5_000_000)).toBe(false);
  });
});
