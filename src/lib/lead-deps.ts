import { sendWithResend } from './email';
import { saveLeadRow } from './lead-store';
import type { LeadDeps } from './lead-service';
import { checkRateLimit, hashIp, neonRateLimitStore } from './rate-limit';
import { loadReport } from './report-store';

export function realLeadDeps(origin: string): LeadDeps {
  const rates = neonRateLimitStore();
  const salt = process.env.RATE_LIMIT_SALT ?? 'trimline';
  return {
    checkRate: (rules, subject) => checkRateLimit(rates, subject, rules, Date.now()),
    hash: (value) => hashIp(value, salt),
    loadReport,
    saveLead: saveLeadRow,
    sendEmail: (msg) =>
      sendWithResend(msg, { apiKey: process.env.RESEND_API_KEY, from: process.env.EMAIL_FROM ?? 'Trimline <onboarding@resend.dev>' }),
    origin,
  };
}
