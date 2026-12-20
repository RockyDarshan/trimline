import { buildReportEmail, type EmailMessage } from './email';
import { leadSchema } from './schemas';
import type { RateRule } from './rate-limit';
import type { StoredReport } from '@/types/report';

/**
 * Lead capture: validate -> bot check -> rate limits -> store -> (maybe) email.
 * Everything that talks to the outside world is passed in, so each rule is testable.
 */

export const LEAD_IP_RULES: RateRule[] = [{ name: 'lead-ip-hour', limit: 5, windowSec: 3600 }];
/** Stops someone using the form to mail-bomb another person's address. */
export const LEAD_EMAIL_RULES: RateRule[] = [{ name: 'lead-email-day', limit: 3, windowSec: 86_400 }];
/** Stays under Resend's free allowance (100 a day). */
export const EMAIL_GLOBAL_RULES: RateRule[] = [{ name: 'email-global-day', limit: 80, windowSec: 86_400 }];

export interface StoredLead {
  email: string;
  company?: string;
  role?: string;
  spendBand?: string;
  reportId: string;
  intent: 'save_report' | 'price_alert';
  wantsCall: boolean;
}

export interface LeadDeps {
  checkRate(rules: RateRule[], subject: string): Promise<{ allowed: boolean; retryAfterSec: number }>;
  hash(value: string): Promise<string>;
  loadReport(id: string): Promise<StoredReport | null>;
  saveLead(lead: StoredLead): Promise<'created' | 'duplicate'>;
  sendEmail(msg: EmailMessage): Promise<boolean>;
  origin: string;
}

export type LeadResult =
  | { ok: true; emailSent: boolean; duplicate: boolean; message: string }
  | { ok: false; status: number; reason: 'bad_request' | 'not_found' | 'rate_limited' | 'unavailable'; message: string; retryAfterSec?: number };

export async function createLead(deps: LeadDeps, ipSubject: string, body: unknown): Promise<LeadResult> {
  // Bots fill every field. Pretend it worked so they learn nothing, and store nothing.
  const honeypot = (body as { website?: unknown } | null)?.website;
  if (typeof honeypot === 'string' && honeypot.length > 0) {
    return { ok: true, emailSent: false, duplicate: false, message: 'Thanks. You are all set.' };
  }

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return { ok: false, status: 400, reason: 'bad_request', message: 'Please enter a valid email address.' };
  }
  const lead = parsed.data;

  try {
    const ip = await deps.checkRate(LEAD_IP_RULES, ipSubject);
    if (!ip.allowed) {
      return { ok: false, status: 429, reason: 'rate_limited', message: 'Too many sign-ups from your connection. Please try again later.', retryAfterSec: ip.retryAfterSec };
    }
    const stored = await deps.loadReport(lead.reportId);
    if (!stored) return { ok: false, status: 404, reason: 'not_found', message: 'We could not find that report.' };

    const wantsEmail = lead.intent === 'save_report';
    if (wantsEmail) {
      const perAddress = await deps.checkRate(LEAD_EMAIL_RULES, await deps.hash(lead.email));
      if (!perAddress.allowed) {
        return { ok: false, status: 429, reason: 'rate_limited', message: 'We have already emailed that address several times today. Please check your inbox and spam folder.', retryAfterSec: perAddress.retryAfterSec };
      }
    }

    const outcome = await deps.saveLead({
      email: lead.email, company: lead.company, role: lead.role, spendBand: lead.spendBand,
      reportId: lead.reportId, intent: lead.intent, wantsCall: lead.intent === 'save_report' && lead.wantsCall,
    });
    const duplicate = outcome === 'duplicate';

    if (!wantsEmail) {
      return { ok: true, emailSent: false, duplicate, message: "You are on the list. We will email you when prices change for the models in your report." };
    }

    const global = await deps.checkRate(EMAIL_GLOBAL_RULES, 'all');
    let emailSent = false;
    if (global.allowed) {
      const { totals, verdict } = stored.report;
      emailSent = await deps.sendEmail(
        buildReportEmail({
          to: lead.email, reportUrl: `${deps.origin}/r/${lead.reportId}`, annualSavings: totals.annualSavings,
          monthlySavings: totals.monthlySavings, currentMonthly: totals.currentMonthly, verdict,
        }),
      );
    }
    const call = lead.wantsCall ? ' We have noted that you would like a call with Meterline.' : '';
    return {
      ok: true, emailSent, duplicate,
      message: emailSent
        ? `Saved. We have emailed you a link to this report.${call}`
        : `Saved, but we could not send the email right now. Bookmark this page's address to come back to it.${call}`,
    };
  } catch {
    // Fail closed: if limits or storage are down, do not send anything.
    return { ok: false, status: 503, reason: 'unavailable', message: 'We could not save that right now. Please try again in a moment.' };
  }
}
