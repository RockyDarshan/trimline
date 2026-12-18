import { runIntake, toDraftLines } from '@/lib/intake';
import { realIntakeDeps, visitorKey } from '@/lib/intake-deps';

export const runtime = 'nodejs';
// Must exceed the 8 s LLM timeout plus database time, or the platform kills the function before our friendly fallback is returned.
export const maxDuration = 30;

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

  // Set by Vercel at the edge; absent when running locally.
  const country = req.headers.get('x-vercel-ip-country');
  const result = await runIntake(realIntakeDeps(), await visitorKey(req), text, { country });
  if (!result.ok) {
    const headers: HeadersInit = result.retryAfterSec ? { 'Retry-After': String(result.retryAfterSec) } : {};
    return Response.json(
      { ok: false, reason: result.reason, message: result.message },
      { status: result.status, headers },
    );
  }
  return Response.json({ ok: true, lines: toDraftLines(result.lines) });
}
