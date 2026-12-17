import { describe, expect, it } from 'vitest';
import { INTAKE_RATE_RULES, checkRateLimit, hashIp, memoryRateLimitStore, windowStartMs } from '@/lib/rate-limit';

const T0 = Date.UTC(2026, 11, 17, 10, 30, 0);

describe('per-visitor rate limit', () => {
  it('allows the hourly limit, blocks the next request, and says when to retry', async () => {
    const store = memoryRateLimitStore();
    for (let i = 0; i < 10; i++) expect((await checkRateLimit(store, 'a', INTAKE_RATE_RULES, T0)).allowed).toBe(true);
    const blocked = await checkRateLimit(store, 'a', INTAKE_RATE_RULES, T0);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBe(30 * 60); // 10:30 -> window ends 11:00
  });

  it('resets in the next window and keeps visitors independent', async () => {
    const store = memoryRateLimitStore();
    for (let i = 0; i < 11; i++) await checkRateLimit(store, 'a', INTAKE_RATE_RULES, T0);
    expect((await checkRateLimit(store, 'b', INTAKE_RATE_RULES, T0)).allowed).toBe(true);
    expect((await checkRateLimit(store, 'a', INTAKE_RATE_RULES, T0 + 31 * 60 * 1000)).allowed).toBe(true);
  });

  it('enforces the daily limit across hourly windows', async () => {
    const store = memoryRateLimitStore();
    let allowed = 0;
    for (let h = 0; h < 12; h++) {
      for (let i = 0; i < 5; i++) {
        if ((await checkRateLimit(store, 'a', INTAKE_RATE_RULES, Date.UTC(2026, 11, 17, h, 5))).allowed) allowed++;
      }
    }
    expect(allowed).toBe(30);
  });

  it('aligns windows to the clock and hashes IPs instead of storing them', async () => {
    expect(windowStartMs(T0, 3600)).toBe(Date.UTC(2026, 11, 17, 10, 0, 0));
    const h1 = await hashIp('203.0.113.7', 'salt');
    expect(h1).toBe(await hashIp('203.0.113.7', 'salt'));
    expect(h1).not.toBe(await hashIp('203.0.113.8', 'salt'));
    expect(h1).not.toContain('203');
    expect(h1).toHaveLength(32);
  });
});
