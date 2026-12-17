import { callAnthropic } from './anthropic';
import { hasDatabase } from './db';
import type { IntakeDeps } from './intake';
import { INTAKE_RATE_RULES, checkRateLimit, hashIp, neonRateLimitStore } from './rate-limit';
import { dailyCapMicro, neonSpendStore, utcDay } from './spend-cap';

/** Wires the real services (Neon, Anthropic) into the intake flow. Server-side only. */
export function realIntakeDeps(): IntakeDeps {
  const rates = neonRateLimitStore();
  const spend = neonSpendStore();
  return {
    enabled: Boolean(process.env.ANTHROPIC_API_KEY) && hasDatabase(),
    checkRate: (subject) => checkRateLimit(rates, subject, INTAKE_RATE_RULES, Date.now()),
    reserve: (micro) => spend.tryReserve(utcDay(Date.now()), micro, dailyCapMicro()),
    settle: (reserved, actual) => spend.adjust(utcDay(Date.now()), actual - reserved),
    callLlm: callAnthropic,
  };
}

export async function visitorKey(req: Request): Promise<string> {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || req.headers.get('x-real-ip') || 'unknown';
  return hashIp(ip, process.env.RATE_LIMIT_SALT ?? 'trimline');
}
