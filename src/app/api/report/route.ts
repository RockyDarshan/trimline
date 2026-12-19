import { visitorKey } from '@/lib/intake-deps';
import { realReportDeps } from '@/lib/report-deps';
import { createReport } from '@/lib/report-service';

export const runtime = 'nodejs';
export const maxDuration = 30;

const MAX_BODY_CHARS = 40_000;

export async function POST(req: Request): Promise<Response> {
  const raw = await req.text();
  if (raw.length > MAX_BODY_CHARS) {
    return Response.json({ ok: false, reason: 'bad_request', message: 'That request is too large.' }, { status: 413 });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ ok: false, reason: 'bad_request', message: 'That request could not be read.' }, { status: 400 });
  }

  const result = await createReport(realReportDeps(), await visitorKey(req), body);
  if (!result.ok) {
    const headers: HeadersInit = result.retryAfterSec ? { 'Retry-After': String(result.retryAfterSec) } : {};
    return Response.json({ ok: false, reason: result.reason, message: result.message, issues: result.issues }, { status: result.status, headers });
  }
  return Response.json({ ok: true, id: result.id });
}
