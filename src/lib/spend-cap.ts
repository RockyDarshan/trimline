import { getSql } from './db';

/**
 * Global daily spend cap on the LLM key, in micro-USD (1 USD = 1,000,000).
 * Money is RESERVED (worst case) before the call and settled to the real cost after, so
 * concurrent visitors cannot overshoot the cap. If the store is down, the caller fails closed.
 */

export const HARD_CAP_USD = 5;

/** Cap from env, but never above the $5 hard cap. Missing or invalid values mean $5. */
export function dailyCapMicro(envValue: string | undefined = process.env.DAILY_SPEND_CAP_USD): number {
  const parsed = envValue === undefined || envValue === '' ? HARD_CAP_USD : Number(envValue);
  const usd = Number.isFinite(parsed) && parsed >= 0 ? Math.min(parsed, HARD_CAP_USD) : HARD_CAP_USD;
  return Math.round(usd * 1_000_000);
}

/** UTC calendar day, e.g. 2026-12-17. The cap resets at 00:00 UTC (05:30 IST). */
export function utcDay(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export interface SpendStore {
  /** Atomically add micro to the day's total if it stays within cap. False = cap reached. */
  tryReserve(day: string, micro: number, capMicro: number): Promise<boolean>;
  /** Add (or, if negative, refund) micro-USD. Never goes below zero. */
  adjust(day: string, deltaMicro: number): Promise<void>;
}

export function neonSpendStore(): SpendStore {
  return {
    async tryReserve(day, micro, capMicro) {
      if (micro > capMicro) return false;
      const sql = getSql();
      const rows = (await sql`
        insert into daily_spend (day, micro_usd) values (${day}, ${micro})
        on conflict (day) do update set micro_usd = daily_spend.micro_usd + ${micro}
        where daily_spend.micro_usd + ${micro} <= ${capMicro}
        returning micro_usd`) as unknown[];
      return rows.length > 0;
    },
    async adjust(day, deltaMicro) {
      const sql = getSql();
      await sql`
        update daily_spend set micro_usd = greatest(0, micro_usd + ${deltaMicro})
        where day = ${day}`;
    },
  };
}

export interface MemorySpendStore extends SpendStore {
  peek(day: string): number;
}

export function memorySpendStore(): MemorySpendStore {
  const spent = new Map<string, number>();
  return {
    async tryReserve(day, micro, capMicro) {
      const current = spent.get(day) ?? 0;
      if (micro > capMicro || current + micro > capMicro) return false;
      spent.set(day, current + micro);
      return true;
    },
    async adjust(day, deltaMicro) {
      spent.set(day, Math.max(0, (spent.get(day) ?? 0) + deltaMicro));
    },
    peek: (day) => spent.get(day) ?? 0,
  };
}
