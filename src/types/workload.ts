import type { ModelId } from './models';

export const TASK_TYPES = [
  'chat', 'classification_extraction', 'summarisation',
  'code_generation', 'rag_qa', 'agentic',
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQS = ['must_stay_frontier', 'good_enough', 'cheapest_that_works'] as const;
export type QualityReq = (typeof QUALITY_REQS)[number];

export const TRACKED_FIELDS = [
  'modelId', 'requestsPerMonth', 'avgInputTokens', 'avgOutputTokens',
  'task', 'quality', 'repeatedPrefixShare', 'batchableShare',
] as const;
export type TrackedField = (typeof TRACKED_FIELDS)[number];

/** 'user' = typed or confirmed by the person; 'inferred' = guessed by the intake LLM. */
export type Source = 'user' | 'inferred';

export interface WorkloadLine {
  id: string;
  label: string;
  modelId: ModelId;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  task: TaskType;
  quality: QualityReq;
  /** 0..1 share of input tokens that is a repeated prefix (system prompt, shared context). */
  repeatedPrefixShare: number;
  /** 0..1 share of requests that can wait up to 24h. */
  batchableShare: number;
  /** Extra calls from retries, as a fraction of requests (0.2 = 20% of requests are retried once). Default 0. */
  retryRate?: number;
  /** Average tokens of earlier conversation re-sent with each request. Default 0. */
  historyTokens?: number;
  /** Missing key = treat as 'user'. */
  sources: Partial<Record<TrackedField, Source>>;
}

export function sourceOf(line: WorkloadLine, field: TrackedField): Source {
  return line.sources[field] ?? 'user';
}
