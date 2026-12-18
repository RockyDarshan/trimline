import type { WorkloadLine, Source, TrackedField } from '@/types/workload';
import type { ModelId } from '@/types/models';
import type { LlmResponse } from './llm';
import { INTAKE_MODEL } from '@/data/intake-model';
import { SYSTEM_PROMPT, WORKLOAD_FUNCTION, MAX_OUTPUT_TOKENS, TOOL_NAME } from './intake-prompt';
import { isRestrictedCountry } from './regions';
import { MAX_INTAKE_CHARS, intakeOutputSchema, intakeRequestSchema, type IntakeOutput } from './schemas';

/**
 * Plain-English intake: guard rails around ONE LLM call.
 * Order: validate input -> rate limit -> reserve spend -> call with timeout -> validate output -> settle.
 * Every failure returns a message that sends the person to the manual form. The tool never
 * depends on the LLM being available, and it fails closed if the limiter or cap store is down.
 */

export type IntakeLine = IntakeOutput['lines'][number];

export type IntakeFailure =
  | 'bad_request' | 'disabled' | 'region_restricted' | 'unavailable' | 'rate_limited' | 'cap_reached'
  | 'timeout' | 'llm_error' | 'no_workload' | 'invalid_output';

export type IntakeResult =
  | { ok: true; lines: IntakeLine[]; costMicroUsd: number }
  | { ok: false; reason: IntakeFailure; status: number; message: string; retryAfterSec?: number };

export interface IntakeDeps {
  enabled: boolean;
  /** True while the LLM key is on a free tier that must not serve EEA/UK/CH visitors. */
  blockRegions: boolean;
  checkRate(subject: string): Promise<{ allowed: boolean; retryAfterSec: number }>;
  reserve(micro: number): Promise<boolean>;
  settle(reservedMicro: number, actualMicro: number): Promise<void>;
  callLlm(text: string, signal: AbortSignal): Promise<LlmResponse>;
}

export const INTAKE_TIMEOUT_MS = 8000;

/** Show this next to the AI intake box. Honest about where the text goes. */
export const INTAKE_PRIVACY_NOTICE =
  "AI intake sends your description to Google's Gemini API (free tier). Google may use it to improve its products and human reviewers may read it, so don't include confidential or personal information. The manual form sends nothing to an AI.";
const MANUAL = 'You can fill in the form manually instead. Nothing you typed is lost.';

const FAILURES: Record<IntakeFailure, { status: number; message: string }> = {
  bad_request: { status: 400, message: `Describe your workload in 10 to ${MAX_INTAKE_CHARS} characters. ${MANUAL}` },
  disabled: { status: 503, message: `AI intake is switched off right now. ${MANUAL}` },
  region_restricted: { status: 403, message: `AI intake is not available in your region right now, because it uses a free-tier AI service that is not offered to users in the EEA, UK and Switzerland. ${MANUAL}` },
  unavailable: { status: 503, message: `AI intake is temporarily unavailable. ${MANUAL}` },
  rate_limited: { status: 429, message: `You have used the AI intake a lot in a short time. ${MANUAL}` },
  cap_reached: { status: 503, message: `AI intake has reached today's usage limit and is paused until tomorrow (00:00 UTC). ${MANUAL}` },
  timeout: { status: 504, message: `The AI took too long to answer. ${MANUAL}` },
  llm_error: { status: 502, message: `The AI service had a problem. ${MANUAL}` },
  no_workload: { status: 422, message: `We could not find an LLM workload in that description. Try adding the model, volume and task, or ${MANUAL.toLowerCase()}` },
  invalid_output: { status: 502, message: `The AI's answer could not be read safely, so we discarded it. ${MANUAL}` },
};

function fail(reason: IntakeFailure, retryAfterSec?: number): IntakeResult {
  const f = FAILURES[reason];
  return { ok: false, reason, status: f.status, message: f.message, ...(retryAfterSec ? { retryAfterSec } : {}) };
}

// ---------------------------------------------------------------- cost bounds (micro-USD)
/** USD per 1M tokens equals micro-USD per token, so cost = tokens x price. */
export function costMicro(inputTokens: number, outputTokens: number): number {
  const m = INTAKE_MODEL;
  return Math.ceil(inputTokens * m.inputPer1M + outputTokens * m.outputPer1M);
}

/** Deliberately pessimistic: 2 characters per token, and the model uses its full output budget. */
export function worstCaseCostMicro(text: string): number {
  const chars = SYSTEM_PROMPT.length + JSON.stringify(WORKLOAD_FUNCTION).length + text.length + 200;
  return costMicro(Math.ceil(chars / 2), MAX_OUTPUT_TOKENS);
}

// ---------------------------------------------------------------- parsing and validation
type ParseResult = { ok: true; lines: IntakeLine[] } | { ok: false; reason: 'no_workload' | 'invalid_output' };

function tryJson(text: string | undefined): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
  } catch {
    return undefined;
  }
}

export function parseLlmResponse(resp: LlmResponse): ParseResult {
  if (resp.stop_reason === 'max_tokens') return { ok: false, reason: 'invalid_output' };
  const toolBlock = resp.content?.find((b) => b.type === 'tool_use' && b.name === TOOL_NAME);
  const payload: unknown = toolBlock ? toolBlock.input : tryJson(resp.content?.find((b) => b.type === 'text')?.text);
  if (payload === undefined || payload === null || typeof payload !== 'object') {
    return { ok: false, reason: 'invalid_output' };
  }
  const lines = (payload as { lines?: unknown }).lines;
  if (Array.isArray(lines) && lines.length === 0) return { ok: false, reason: 'no_workload' };
  const parsed = intakeOutputSchema.safeParse(payload);
  return parsed.success ? { ok: true, lines: parsed.data.lines } : { ok: false, reason: 'invalid_output' };
}

// ---------------------------------------------------------------- orchestration
class IntakeTimeout extends Error {}

export async function runIntake(
  deps: IntakeDeps,
  subject: string,
  rawText: unknown,
  opts: { timeoutMs?: number; country?: string | null } = {},
): Promise<IntakeResult> {
  const timeoutMs = opts.timeoutMs ?? INTAKE_TIMEOUT_MS;
  const input = intakeRequestSchema.safeParse({ text: rawText });
  if (!input.success) return fail('bad_request');
  const text = input.data.text;

  if (!deps.enabled) return fail('disabled');
  if (deps.blockRegions && isRestrictedCountry(opts.country)) return fail('region_restricted');

  // Fail closed: if the limiter or the spend store errors, do NOT call the LLM.
  let reserved = 0;
  try {
    const rate = await deps.checkRate(subject);
    if (!rate.allowed) return fail('rate_limited', rate.retryAfterSec);
    reserved = worstCaseCostMicro(text);
    if (!(await deps.reserve(reserved))) return fail('cap_reached');
  } catch {
    return fail('unavailable');
  }

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;
  let response: LlmResponse;
  try {
    const call = deps.callLlm(text, controller.signal);
    call.catch(() => undefined); // an aborted call must not become an unhandled rejection
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        // Flag first: aborting makes the call reject immediately, and that rejection can win the race.
        timedOut = true;
        controller.abort();
        reject(new IntakeTimeout());
      }, timeoutMs);
    });
    response = await Promise.race([call, timeout]);
  } catch (err) {
    if (!timedOut) console.error('intake LLM call failed:', err instanceof Error ? err.message : String(err));
    // The provider may still have billed us, so the reservation stays in the daily total.
    return fail(timedOut || err instanceof IntakeTimeout ? 'timeout' : 'llm_error');
  } finally {
    clearTimeout(timer);
  }

  const actual = response.usage ? costMicro(response.usage.input_tokens, response.usage.output_tokens) : reserved;
  try {
    await deps.settle(reserved, Math.min(actual, reserved));
  } catch {
    /* a failed refund only makes the cap more conservative */
  }

  const parsed = parseLlmResponse(response);
  if (!parsed.ok) return fail(parsed.reason);
  return { ok: true, lines: parsed.lines, costMicroUsd: Math.min(actual, reserved) };
}

// ---------------------------------------------------------------- to the review screen
export type DraftLine = Omit<WorkloadLine, 'modelId'> & { modelId: ModelId | null };

/** Intake lines become editable draft lines. Inferred fields are marked; a null model must be picked. */
export function toDraftLines(lines: IntakeLine[]): DraftLine[] {
  return lines.map((l, i) => {
    const sources: Partial<Record<TrackedField, Source>> = {};
    for (const f of l.inferredFields) sources[f] = 'inferred';
    if (l.modelId === null) sources.modelId = 'inferred';
    return {
      id: `line-${i + 1}`,
      label: l.label,
      modelId: l.modelId,
      requestsPerMonth: l.requestsPerMonth,
      avgInputTokens: l.avgInputTokens,
      avgOutputTokens: l.avgOutputTokens,
      task: l.task,
      quality: l.quality,
      repeatedPrefixShare: l.repeatedPrefixShare,
      batchableShare: l.batchableShare,
      sources,
    };
  });
}
