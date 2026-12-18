import { describe, expect, it, vi } from 'vitest';
import type { LlmResponse } from '@/lib/llm';
import { INTAKE_PRIVACY_NOTICE, runIntake, toDraftLines, worstCaseCostMicro, costMicro, type IntakeDeps } from '@/lib/intake';
import { TOOL_NAME } from '@/lib/intake-prompt';

const goodLine = {
  label: 'Support bot', modelId: null, requestsPerMonth: 40_000, avgInputTokens: 3500, avgOutputTokens: 300,
  task: 'chat', quality: 'good_enough', repeatedPrefixShare: 0.6, batchableShare: 0,
  inferredFields: ['modelId', 'avgInputTokens', 'avgOutputTokens', 'repeatedPrefixShare'],
};
const okResponse = (input: unknown = { lines: [goodLine] }): LlmResponse => ({
  content: [{ type: 'tool_use', name: TOOL_NAME, input }],
  usage: { input_tokens: 1500, output_tokens: 200 },
  stop_reason: 'tool_use',
});

function makeDeps(over: Partial<IntakeDeps> = {}) {
  const calls = { llm: 0, reserved: [] as number[], settled: [] as Array<[number, number]> };
  const deps: IntakeDeps = {
    enabled: true,
    blockRegions: true,
    checkRate: async () => ({ allowed: true, retryAfterSec: 0 }),
    reserve: async (m) => { calls.reserved.push(m); return true; },
    settle: async (r, a) => { calls.settled.push([r, a]); },
    callLlm: async () => { calls.llm++; return okResponse(); },
    ...over,
  };
  return { deps, calls };
}
const TEXT = 'We run a support bot on GPT-4-class models, 40k chats a month, long system prompt.';

describe('AI intake flow (all failures fall back to the manual form)', () => {
  it('returns validated lines and settles the reservation down to the real cost', async () => {
    const { deps, calls } = makeDeps();
    const r = await runIntake(deps, 'visitor-1', TEXT);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.lines).toHaveLength(1);
      const [reserved, actual] = calls.settled[0]!;
      expect(actual).toBe(costMicro(1500, 200));
      expect(actual).toBeLessThan(reserved);
    }
  });

  it('rejects bad input before any limiter, spend or LLM work happens', async () => {
    const { deps, calls } = makeDeps();
    for (const bad of ['short', 'a'.repeat(1001), undefined, 42]) {
      const r = await runIntake(deps, 'v', bad);
      expect(r).toMatchObject({ ok: false, reason: 'bad_request', status: 400 });
    }
    expect(calls.llm).toBe(0);
    expect(calls.reserved).toHaveLength(0);
  });

  it('stops rate-limited visitors without calling the LLM or spending anything', async () => {
    const { deps, calls } = makeDeps({ checkRate: async () => ({ allowed: false, retryAfterSec: 120 }) });
    const r = await runIntake(deps, 'v', TEXT);
    expect(r).toMatchObject({ ok: false, reason: 'rate_limited', status: 429, retryAfterSec: 120 });
    expect(calls.llm).toBe(0);
    expect(calls.reserved).toHaveLength(0);
  });

  it('pauses intake when the daily cap is reached and says the manual form still works', async () => {
    const { deps, calls } = makeDeps({ reserve: async () => false });
    const r = await runIntake(deps, 'v', TEXT);
    expect(r).toMatchObject({ ok: false, reason: 'cap_reached', status: 503 });
    if (!r.ok) expect(r.message).toMatch(/manually/i);
    expect(calls.llm).toBe(0);
  });

  it('fails closed when the limiter or spend store is down', async () => {
    const down = makeDeps({ checkRate: async () => { throw new Error('db down'); } });
    expect(await runIntake(down.deps, 'v', TEXT)).toMatchObject({ ok: false, reason: 'unavailable' });
    expect(down.calls.llm).toBe(0);
    const off = makeDeps({ enabled: false });
    expect(await runIntake(off.deps, 'v', TEXT)).toMatchObject({ ok: false, reason: 'disabled' });
  });

  it('aborts a slow LLM call at the timeout and keeps the reservation in the daily total', async () => {
    let aborted = false;
    const { deps, calls } = makeDeps({
      callLlm: (_t, signal) => new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => { aborted = true; reject(new Error('aborted')); });
      }),
    });
    const r = await runIntake(deps, 'v', TEXT, { timeoutMs: 25 });
    expect(r).toMatchObject({ ok: false, reason: 'timeout', status: 504 });
    expect(aborted).toBe(true);
    expect(calls.reserved).toHaveLength(1);
    expect(calls.settled).toHaveLength(0);
  });

  it('turns an LLM or network error into a manual-form fallback', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { deps } = makeDeps({ callLlm: async () => { throw new Error('500'); } });
    const r = await runIntake(deps, 'v', TEXT);
    expect(r).toMatchObject({ ok: false, reason: 'llm_error' });
    if (!r.ok) expect(r.message).toMatch(/form manually/i);
    expect(spy).toHaveBeenCalledOnce(); // logged server-side for debugging, never sent to the visitor
    spy.mockRestore();
  });

  it('discards output that fails the schema, is truncated, or is not JSON', async () => {
    const cases: LlmResponse[] = [
      okResponse({ lines: [{ ...goodLine, task: 'poetry' }] }),
      okResponse({ lines: [{ ...goodLine, batchableShare: 3 }] }),
      { content: [{ type: 'text', text: 'Sure! Here is your savings estimate: $400' }], usage: { input_tokens: 10, output_tokens: 10 } },
      { ...okResponse(), stop_reason: 'max_tokens' },
      { content: [] },
    ];
    for (const resp of cases) {
      const { deps } = makeDeps({ callLlm: async () => resp });
      expect(await runIntake(deps, 'v', TEXT)).toMatchObject({ ok: false, reason: 'invalid_output' });
    }
  });

  it('accepts JSON returned as text (with code fences) and reports an empty answer as no workload', async () => {
    const fenced: LlmResponse = { content: [{ type: 'text', text: '```json\n' + JSON.stringify({ lines: [goodLine] }) + '\n```' }] };
    expect((await runIntake(makeDeps({ callLlm: async () => fenced }).deps, 'v', TEXT)).ok).toBe(true);
    const empty = makeDeps({ callLlm: async () => okResponse({ lines: [] }) });
    expect(await runIntake(empty.deps, 'v', TEXT)).toMatchObject({ ok: false, reason: 'no_workload', status: 422 });
  });

  it('marks inferred fields for review and forces a model choice when the model is unknown', () => {
    const [draft] = toDraftLines([goodLine] as never);
    expect(draft?.modelId).toBeNull();
    expect(draft?.sources.modelId).toBe('inferred');
    expect(draft?.sources.avgInputTokens).toBe('inferred');
    expect(draft?.sources.requestsPerMonth).toBeUndefined(); // stated by the user
    expect(draft?.id).toBe('line-1');
  });

  it('keeps the worst-case reservation small enough that $5/day allows over a hundred calls at once', () => {
    const worst = worstCaseCostMicro('a'.repeat(1000));
    expect(worst).toBeLessThan(60_000); // under $0.06, counted at list price even on the free tier
    expect(Math.floor(5_000_000 / worst)).toBeGreaterThan(100);
    // A realistic call (1,500 tokens in, 600 out including thinking) costs a fraction of that.
    expect(costMicro(1500, 600)).toBeLessThan(10_000);
  });

  it('blocks EEA, UK and Swiss visitors while on the free tier, before any limiter, spend or LLM work', async () => {
    const { deps, calls } = makeDeps();
    for (const country of ['DE', 'fr', 'GB', 'CH', 'NO']) {
      expect(await runIntake(deps, 'v', TEXT, { country })).toMatchObject({ ok: false, reason: 'region_restricted', status: 403 });
    }
    expect(calls.llm).toBe(0);
    expect(calls.reserved).toHaveLength(0);
  });

  it('allows other countries, unknown location, and everyone once the key is on a paid tier', async () => {
    const { deps } = makeDeps();
    expect((await runIntake(deps, 'v', TEXT, { country: 'IN' })).ok).toBe(true);
    expect((await runIntake(deps, 'v', TEXT, { country: null })).ok).toBe(true);
    expect((await runIntake(deps, 'v', TEXT)).ok).toBe(true);
    const paid = makeDeps({ blockRegions: false });
    expect((await runIntake(paid.deps, 'v', TEXT, { country: 'DE' })).ok).toBe(true);
  });

  it('tells visitors where their text goes', () => {
    expect(INTAKE_PRIVACY_NOTICE).toMatch(/Google/);
    expect(INTAKE_PRIVACY_NOTICE).toMatch(/confidential/i);
    expect(INTAKE_PRIVACY_NOTICE).toMatch(/manual form sends nothing/i);
  });
});
