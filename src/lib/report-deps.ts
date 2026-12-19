import { checkRateLimit, neonRateLimitStore } from './rate-limit';
import { newReportId, saveReportRow } from './report-store';
import { REPORT_RATE_RULES, type ReportDeps } from './report-service';

export function realReportDeps(): ReportDeps {
  const rates = neonRateLimitStore();
  return {
    checkRate: (subject) => checkRateLimit(rates, subject, REPORT_RATE_RULES, Date.now()),
    save: saveReportRow,
    newId: newReportId,
    now: () => new Date(),
  };
}
