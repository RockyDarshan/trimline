import type { StoredReport } from '@/types/report';
import { analyzeWorkload } from './cost-engine';
import type { RateRule } from './rate-limit';
import { workloadSchema } from './schemas';

/** Creating a report: validate -> rate limit -> run the deterministic engine -> save. No LLM here. */

export const REPORT_RATE_RULES: RateRule[] = [{ name: 'report-hour', limit: 30, windowSec: 3600 }];

export interface ReportDeps {
  checkRate(subject: string): Promise<{ allowed: boolean; retryAfterSec: number }>;
  save(stored: StoredReport): Promise<void>;
  newId(): string;
  now(): Date;
}

export type ReportResult =
  | { ok: true; id: string }
  | { ok: false; status: number; reason: 'bad_request' | 'rate_limited' | 'unavailable'; message: string; retryAfterSec?: number; issues?: string[] };

export async function createReport(deps: ReportDeps, subject: string, body: unknown): Promise<ReportResult> {
  const parsed = workloadSchema.safeParse(body);
  if (!parsed.success) {
    const issues = parsed.error.issues.slice(0, 5).map((i) => `${i.path.join('.') || 'body'}: ${i.message}`);
    return { ok: false, status: 400, reason: 'bad_request', message: 'Some of the workload values are not valid. Please check the form.', issues };
  }

  try {
    const rate = await deps.checkRate(subject);
    if (!rate.allowed) {
      return { ok: false, status: 429, reason: 'rate_limited', message: 'You have created a lot of reports in a short time. Please try again a little later.', retryAfterSec: rate.retryAfterSec };
    }
    const id = deps.newId();
    const report = analyzeWorkload(parsed.data.lines, { id, createdAt: deps.now().toISOString() });
    await deps.save({ report, lines: parsed.data.lines });
    return { ok: true, id };
  } catch {
    return { ok: false, status: 503, reason: 'unavailable', message: 'We could not save your report right now. Your form is still here, so please try again in a moment.' };
  }
}
