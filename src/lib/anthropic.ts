import { buildRequestBody } from './intake-prompt';

export interface LlmResponse {
  content: Array<{ type: string; name?: string; input?: unknown; text?: string }>;
  usage?: { input_tokens: number; output_tokens: number };
  stop_reason?: string;
}

/** The single outbound LLM call. The key is read server-side only and never logged. */
export async function callAnthropic(text: string, signal: AbortSignal): Promise<LlmResponse> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error('ANTHROPIC_API_KEY is not set');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(buildRequestBody(text)),
    signal,
  });
  if (!res.ok) throw new Error(`Anthropic API returned ${res.status}`);
  return (await res.json()) as LlmResponse;
}
