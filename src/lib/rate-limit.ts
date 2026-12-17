import { getSql } from './db';

/**
 * Fixed-window rate limiting, stored in Postgres because serverless functions share no memory.
 * increment() is a single atomic upsert, so concurrent requests cannot slip past the limit.
 */

export interface RateRule {
  name: string;
  limit: number;
  windowSec: number;
}

export interface RateLimitStore {
  /** Atomically add 1 to the counter for (key, window) and return the new count. */
  increment(key: string, windowStartMs: number): Promise<number>;
}

/** Per visitor: 10 AI intakes an hour and 30 a day. Real users need one or two. */
export const INTAKE_RATE_RULES: RateRule[] = [
  { name: 'intake-hour', limit: 10, windowSec: 3600 },
  { name: 'intake-day', limit: 30, windowSec: 86_400 },
];

export function windowStartMs(nowMs: number, windowSec: number): number {
  const w = windowSec * 1000;
  return Math.floor(nowMs / w) * w;
}

export async function checkRateLimit(
  store: RateLimitStore,
  subject: string,
  rules: RateRule[],
  nowMs: number,
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  for (const rule of rules) {
    const start = windowStartMs(nowMs, rule.windowSec);
    const count = await store.increment(`${rule.name}:${subject}`, start);
    if (count > rule.limit) {
      const retryAfterSec = Math.max(1, Math.ceil((start + rule.windowSec * 1000 - nowMs) / 1000));
      return { allowed: false, retryAfterSec };
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

/** Store a salted hash, never the raw IP address. */
export async function hashIp(ip: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
}

export function neonRateLimitStore(): RateLimitStore {
  return {
    async increment(key, startMs) {
      const sql = getSql();
      const windowStart = new Date(startMs).toISOString();
      const rows = (await sql`
        insert into rate_limits (key, window_start, count)
        values (${key}, ${windowStart}, 1)
        on conflict (key, window_start) do update set count = rate_limits.count + 1
        returning count`) as Array<{ count: number }>;
      // Housekeeping on ~2% of calls: drop windows older than 3 days.
      if (Math.random() < 0.02) {
        await sql`delete from rate_limits where window_start < now() - interval '3 days'`;
      }
      return Number(rows[0]?.count ?? 0);
    },
  };
}

export function memoryRateLimitStore(): RateLimitStore {
  const counts = new Map<string, number>();
  return {
    async increment(key, startMs) {
      const k = `${key}@${startMs}`;
      const next = (counts.get(k) ?? 0) + 1;
      counts.set(k, next);
      return next;
    },
  };
}
