import { afterEach, describe, expect, it, vi } from 'vitest';
import { INTAKE_MODEL } from '@/data/intake-model';
import { callGemini, geminiUrl, normalizeGeminiResponse } from '@/lib/gemini';
import { buildRequestBody } from '@/lib/intake-prompt';
import { parseLlmResponse } from '@/lib/intake';
import { TOOL_NAME } from '@/lib/intake-prompt';

const line = {
  label: 'Support bot', modelId: 'unknown', requestsPerMonth: 40_000, avgInputTokens: 3500, avgOutputTokens: 300,
  task: 'chat', quality: 'good_enough', repeatedPrefixShare: 0.6, batchableShare: 0, inferredFields: ['modelId'],
};

describe('Gemini provider adapter', () => {
  it('calls the configured intake model and keeps the key out of the URL and the body', () => {
    expect(geminiUrl()).toBe(`https://generativelanguage.googleapis.com/v1beta/models/${INTAKE_MODEL.apiName}:generateContent`);
    expect(geminiUrl()).not.toMatch(/key=/i);
    expect(JSON.stringify(buildRequestBody('hello there, 10k chats'))).not.toMatch(/api[_-]?key/i);
  });

  it('pins the intake model to a dated, priced, sourced config and never to a moving alias', () => {
    expect(INTAKE_MODEL.apiName).not.toMatch(/latest$/);
    expect(INTAKE_MODEL.inputPer1M).toBeGreaterThan(0);
    expect(INTAKE_MODEL.outputPer1M).toBeGreaterThan(0);
    expect(INTAKE_MODEL.priceSource).toMatch(/^https:\/\//);
    expect(INTAKE_MODEL.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('turns a function-call answer into the neutral shape, and the intake parser accepts it', () => {
    const raw = {
      candidates: [{ finishReason: 'STOP', content: { parts: [{ functionCall: { name: TOOL_NAME, args: { lines: [line] } } }] } }],
      usageMetadata: { promptTokenCount: 1800, candidatesTokenCount: 150, thoughtsTokenCount: 300 },
    };
    const resp = normalizeGeminiResponse(raw);
    expect(resp.content[0]).toMatchObject({ type: 'tool_use', name: TOOL_NAME });
    expect(resp.usage).toEqual({ input_tokens: 1800, output_tokens: 450 }); // thinking tokens are billed as output
    const parsed = parseLlmResponse(resp);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.lines[0]?.modelId).toBeNull();
  });

  it('ignores thinking text and still reads JSON returned as plain text', () => {
    const raw = {
      candidates: [{ finishReason: 'STOP', content: { parts: [
        { text: 'Let me think about this…', thought: true },
        { text: JSON.stringify({ lines: [line] }) },
      ] } }],
    };
    const resp = normalizeGeminiResponse(raw);
    expect(resp.content).toHaveLength(1);
    expect(parseLlmResponse(resp).ok).toBe(true);
  });

  it('treats truncation, safety blocks and empty candidates as unusable output', () => {
    const truncated = normalizeGeminiResponse({ candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ functionCall: { name: TOOL_NAME, args: { lines: [line] } } }] } }] });
    expect(truncated.stop_reason).toBe('max_tokens');
    expect(parseLlmResponse(truncated)).toEqual({ ok: false, reason: 'invalid_output' });
    const blocked = normalizeGeminiResponse({ candidates: [{ finishReason: 'SAFETY' }] });
    expect(parseLlmResponse(blocked)).toEqual({ ok: false, reason: 'invalid_output' });
    expect(parseLlmResponse(normalizeGeminiResponse({}))).toEqual({ ok: false, reason: 'invalid_output' });
  });

  it('never throws on malformed responses', () => {
    for (const bad of [null, undefined, 'text', 42, [], { candidates: 'x' }, { candidates: [null] }]) {
      expect(() => normalizeGeminiResponse(bad as never)).not.toThrow();
    }
  });

  describe('callGemini (fetch stubbed)', () => {
    afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

    it('sends the key only in the x-goog-api-key header and returns a normalised answer', async () => {
      vi.stubEnv('GEMINI_API_KEY', 'test-key-123');
      const fetchMock = vi.fn(async () => new Response(JSON.stringify({
        candidates: [{ finishReason: 'STOP', content: { parts: [{ functionCall: { name: TOOL_NAME, args: { lines: [line] } } }] } }],
      }), { status: 200 }));
      vi.stubGlobal('fetch', fetchMock);
      const resp = await callGemini('40k chats a month on a support bot', new AbortController().signal);
      const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
      expect(url).toBe(geminiUrl());
      expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('test-key-123');
      expect(url).not.toContain('test-key-123');
      expect(String(init.body)).not.toContain('test-key-123');
      expect(init.method).toBe('POST');
      expect(resp.content[0]?.type).toBe('tool_use');
    });

    it('throws with the status and Google error text (for server logs only) when the API rejects the request', async () => {
      vi.stubEnv('GEMINI_API_KEY', 'test-key-123');
      vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: { message: 'Invalid JSON payload received.' } }), { status: 400 })));
      await expect(callGemini('x'.repeat(20), new AbortController().signal)).rejects.toThrow(/400.*Invalid JSON payload/);
    });

    it('refuses to call out without a key', async () => {
      vi.stubEnv('GEMINI_API_KEY', '');
      vi.stubGlobal('fetch', vi.fn());
      await expect(callGemini('x'.repeat(20), new AbortController().signal)).rejects.toThrow(/GEMINI_API_KEY/);
      expect(fetch).not.toHaveBeenCalled();
    });
  });
});
