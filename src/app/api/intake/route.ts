import { runIntake, toDraftLines } from '@/lib/intake';
import { realIntakeDeps, visitorKey } from '@/lib/intake-deps';

export const runtime = 'nodejs';
export const maxDuration = 15;

const MAX_BODY_CHARS = 5000;

export async function POST(req: Request): Promise<Response> {
  const raw = await req.text();
  if (raw.length > MAX_BODY_CHARS) {
    return Response.json({ ok: false, reason: 'bad_request', message: 'That request is too large. You can fill in the form manually instead.' }, { status: 413 });
  }

  let text: unknown;
  try {
    text = (JSON.parse(raw) as { text?: unknown }).text;
  } catch {
    text = undefined;
  }

  const result = await runIntake(realIntakeDeps(), await visitorKey(req), text);
  if (!result.ok) {
    const headers: HeadersInit = result.retryAfterSec ? { 'Retry-After': String(result.retryAfterSec) } : {};
    return Response.json(
      { ok: false, reason: result.reason, message: result.message },
      { status: result.status, headers },
    );
  }
  return Response.json({ ok: true, lines: toDraftLines(result.lines) });
}
