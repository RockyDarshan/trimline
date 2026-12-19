import { z } from 'zod';
import { MODEL_IDS, type ModelId } from '@/types/models';
import {
  QUALITY_REQS, TASK_TYPES,
  type QualityReq, type Source, type TaskType, type TrackedField, type WorkloadLine,
} from '@/types/workload';
import type { DraftLine } from '@/lib/intake';
import { MAX_LINES, sourcesSchema, workloadLineSchema } from '@/lib/schemas';

/**
 * Form logic with no React in it, so it is easy to test: string-based form lines, friendly
 * validation, saved state that survives a reload, and the rule that AI guesses must be reviewed.
 */

export const STORAGE_KEY = 'trimline:draft:v1';

export interface FormLine {
  id: string;
  label: string;
  modelId: ModelId | '';
  requestsPerMonth: string;
  avgInputTokens: string;
  avgOutputTokens: string;
  task: TaskType;
  quality: QualityReq;
  repeatedPrefixPct: string;
  batchablePct: string;
  retryPct: string;
  historyTokens: string;
  sources: Partial<Record<TrackedField, Source>>;
}

export type LineField =
  | 'label' | 'modelId' | 'requestsPerMonth' | 'avgInputTokens' | 'avgOutputTokens'
  | 'repeatedPrefixPct' | 'batchablePct' | 'retryPct' | 'historyTokens';
export type LineErrors = Partial<Record<LineField, string>>;

/** Which form field edits which tracked (AI-inferred) field. */
export const TRACKED_OF: Partial<Record<LineField, TrackedField>> = {
  modelId: 'modelId',
  requestsPerMonth: 'requestsPerMonth',
  avgInputTokens: 'avgInputTokens',
  avgOutputTokens: 'avgOutputTokens',
  repeatedPrefixPct: 'repeatedPrefixShare',
  batchablePct: 'batchableShare',
};

export function emptyFormLine(id = 'line-1'): FormLine {
  return {
    id, label: '', modelId: '', requestsPerMonth: '', avgInputTokens: '', avgOutputTokens: '',
    task: 'chat', quality: 'good_enough',
    repeatedPrefixPct: '0', batchablePct: '0', retryPct: '0', historyTokens: '0',
    sources: {},
  };
}

let counter = 0;
export function newLineId(): string {
  counter += 1;
  return `line-${Date.now().toString(36)}${counter}`;
}

export const EXAMPLE_LINES: FormLine[] = [
  { ...emptyFormLine('example-1'), label: 'Support chatbot', modelId: 'gpt-6.3-astra', requestsPerMonth: '40000',
    avgInputTokens: '3500', avgOutputTokens: '300', task: 'chat', quality: 'good_enough', repeatedPrefixPct: '60' },
  { ...emptyFormLine('example-2'), label: 'Nightly ticket tagging', modelId: 'gpt-6.3-astra', requestsPerMonth: '200000',
    avgInputTokens: '600', avgOutputTokens: '30', task: 'classification_extraction', quality: 'cheapest_that_works',
    repeatedPrefixPct: '50', batchablePct: '100' },
];

// ---------------------------------------------------------------- parsing
/** "40000", "40,000", "40k", "2.5m" -> whole number, else null. */
export function parseCount(text: string): number | null {
  const m = /^(\d+(?:\.\d+)?)\s*([km])?$/i.exec(text.trim().replace(/[,_\s]/g, ''));
  if (!m) return null;
  const mult = m[2]?.toLowerCase() === 'k' ? 1_000 : m[2]?.toLowerCase() === 'm' ? 1_000_000 : 1;
  const value = Number(m[1]) * mult;
  return Number.isInteger(value) ? value : null;
}

/** "60" or "60%" -> 60, else null. */
export function parsePercent(text: string): number | null {
  const t = text.trim().replace(/%$/, '');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

// ---------------------------------------------------------------- validation
export function validateLine(form: FormLine): { ok: true; line: WorkloadLine } | { ok: false; errors: LineErrors } {
  const errors: LineErrors = {};
  const label = form.label.trim();
  if (!label) errors.label = 'Give this workload a name.';
  if (label.length > 80) errors.label = 'Keep the name under 80 characters.';
  if (!form.modelId) errors.modelId = 'Choose the model you use today.';

  const requests = parseCount(form.requestsPerMonth);
  if (requests === null || requests < 1) errors.requestsPerMonth = 'Enter requests per month as a whole number, for example 40000 or 40k.';
  const input = parseCount(form.avgInputTokens);
  if (input === null || input < 1) errors.avgInputTokens = 'Enter the average input tokens per request, 1 or more.';
  const output = parseCount(form.avgOutputTokens);
  if (output === null) errors.avgOutputTokens = 'Enter the average output tokens per request, 0 or more.';

  const prefix = parsePercent(form.repeatedPrefixPct);
  if (prefix === null || prefix < 0 || prefix > 100) errors.repeatedPrefixPct = 'Enter a percentage from 0 to 100.';
  const batch = parsePercent(form.batchablePct);
  if (batch === null || batch < 0 || batch > 100) errors.batchablePct = 'Enter a percentage from 0 to 100.';
  const retry = parsePercent(form.retryPct);
  if (retry === null || retry < 0 || retry > 500) errors.retryPct = 'Enter a percentage from 0 to 500.';
  const history = parseCount(form.historyTokens);
  if (history === null) errors.historyTokens = 'Enter tokens of re-sent history per request, 0 or more.';

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const line: WorkloadLine = {
    id: form.id,
    label,
    modelId: form.modelId as ModelId,
    requestsPerMonth: requests as number,
    avgInputTokens: input as number,
    avgOutputTokens: output as number,
    task: form.task,
    quality: form.quality,
    repeatedPrefixShare: (prefix as number) / 100,
    batchableShare: (batch as number) / 100,
    retryRate: (retry as number) / 100,
    historyTokens: history as number,
    sources: form.sources,
  };
  // Last line of defence: the same schema the server uses.
  const check = workloadLineSchema.safeParse(line);
  if (!check.success) {
    return { ok: false, errors: { requestsPerMonth: 'One of these numbers is outside the supported range.' } };
  }
  return { ok: true, line };
}

export function validateForm(
  lines: FormLine[],
): { ok: true; lines: WorkloadLine[] } | { ok: false; errors: Record<string, LineErrors> } {
  const out: WorkloadLine[] = [];
  const errors: Record<string, LineErrors> = {};
  for (const form of lines) {
    const r = validateLine(form);
    if (r.ok) out.push(r.line);
    else errors[form.id] = r.errors;
  }
  return Object.keys(errors).length === 0 ? { ok: true, lines: out } : { ok: false, errors };
}

// ---------------------------------------------------------------- AI intake -> form
export function fromDraft(draft: DraftLine, id: string): FormLine {
  const pct = (n: number) => String(Math.round(n * 100));
  return {
    id,
    label: draft.label,
    modelId: draft.modelId ?? '',
    requestsPerMonth: String(draft.requestsPerMonth),
    avgInputTokens: String(draft.avgInputTokens),
    avgOutputTokens: String(draft.avgOutputTokens),
    task: draft.task,
    quality: draft.quality,
    repeatedPrefixPct: pct(draft.repeatedPrefixShare),
    batchablePct: pct(draft.batchableShare),
    retryPct: '0',
    historyTokens: '0',
    sources: draft.sources,
  };
}

/** A form with one untouched line can be replaced by AI results; otherwise they are appended. */
export function isPristine(lines: FormLine[]): boolean {
  const first = lines[0];
  if (lines.length !== 1 || !first) return false;
  const blank = emptyFormLine(first.id);
  return JSON.stringify({ ...first, sources: {} }) === JSON.stringify(blank);
}

export function mergeIntake(existing: FormLine[], incoming: FormLine[]): FormLine[] {
  return (isPristine(existing) ? incoming : [...existing, ...incoming]).slice(0, MAX_LINES);
}

/** Editing a field means the person has looked at it, so it is no longer "inferred". */
export function clearInferred(line: FormLine, field: LineField): FormLine {
  const tracked = TRACKED_OF[field];
  if (!tracked || line.sources[tracked] !== 'inferred') return line;
  const sources = { ...line.sources };
  delete sources[tracked];
  return { ...line, sources };
}

export function countInferred(lines: FormLine[]): number {
  return lines.reduce((n, l) => n + Object.values(l.sources).filter((s) => s === 'inferred').length, 0);
}

// ---------------------------------------------------------------- persistence
const formLineSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().max(200),
  modelId: z.union([z.enum(MODEL_IDS), z.literal('')]),
  requestsPerMonth: z.string().max(30),
  avgInputTokens: z.string().max(30),
  avgOutputTokens: z.string().max(30),
  task: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQS),
  repeatedPrefixPct: z.string().max(30),
  batchablePct: z.string().max(30),
  retryPct: z.string().max(30),
  historyTokens: z.string().max(30),
  sources: sourcesSchema,
});
const storedSchema = z.object({ v: z.literal(1), lines: z.array(formLineSchema).min(1).max(MAX_LINES) });

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function serializeDraft(lines: FormLine[]): string {
  return JSON.stringify({ v: 1, lines });
}

/** Never trusts what is in storage: anything corrupt, old or oversized falls back to a blank form. */
export function deserializeDraft(raw: string | null): FormLine[] {
  if (!raw) return [emptyFormLine()];
  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    return parsed.success ? (parsed.data.lines as FormLine[]) : [emptyFormLine()];
  } catch {
    return [emptyFormLine()];
  }
}

export function loadDraft(storage: StorageLike | undefined): FormLine[] {
  try {
    return deserializeDraft(storage?.getItem(STORAGE_KEY) ?? null);
  } catch {
    return [emptyFormLine()];
  }
}

export function saveDraft(storage: StorageLike | undefined, lines: FormLine[]): void {
  try {
    storage?.setItem(STORAGE_KEY, serializeDraft(lines));
  } catch {
    /* storage can be full or blocked (private mode); the form still works without it */
  }
}

export function clearDraft(storage: StorageLike | undefined): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
