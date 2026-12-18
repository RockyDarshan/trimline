import { INTAKE_MODEL } from '@/data/intake-model';
import { buildRequestBody } from './intake-prompt';
import type { LlmResponse } from './llm';

/** The single outbound LLM call. The key is read server-side, sent in a header, and never logged. */

export function geminiUrl(): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${INTAKE_MODEL.apiName}:generateContent`;
}

interface GeminiPart {
  text?: string;
  thought?: boolean;
  functionCall?: { name?: string; args?: unknown };
}
interface GeminiRaw {
  candidates?: Array<{ content?: { parts?: GeminiPart[] }; finishReason?: string }>;
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
}

/** Convert Gemini's response into the provider-neutral shape. Never throws on odd input. */
export function normalizeGeminiResponse(raw: unknown): LlmResponse {
  const r = (raw && typeof raw === 'object' ? raw : {}) as GeminiRaw;
  const candidate = r.candidates?.[0];
  const content: LlmResponse['content'] = [];
  for (const part of candidate?.content?.parts ?? []) {
    if (part.functionCall) {
      content.push({ type: 'tool_use', name: part.functionCall.name, input: part.functionCall.args });
    } else if (typeof part.text === 'string' && !part.thought) {
      content.push({ type: 'text', text: part.text });
    }
  }
  const u = r.usageMetadata;
  const reason = candidate?.finishReason;
  return {
    content,
    // Thinking tokens are billed as output, so they count toward cost.
    ...(u ? { usage: { input_tokens: u.promptTokenCount ?? 0, output_tokens: (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0) } } : {}),
    stop_reason: reason === 'MAX_TOKENS' ? 'max_tokens' : (reason ?? 'unknown').toLowerCase(),
  };
}

async function errorDetail(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    return (body.error?.message ?? '').slice(0, 200);
  } catch {
    return '';
  }
}

export async function callGemini(text: string, signal: AbortSignal): Promise<LlmResponse> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not set');
  const res = await fetch(geminiUrl(), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify(buildRequestBody(text)),
    signal,
  });
  if (!res.ok) throw new Error(`Gemini API returned ${res.status}: ${await errorDetail(res)}`);
  return normalizeGeminiResponse(await res.json());
}
