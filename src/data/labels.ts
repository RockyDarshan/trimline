import type { Tier } from '@/types/models';
import type { QualityReq, TaskType } from '@/types/workload';

export const TASK_LABELS: Record<TaskType, string> = {
  chat: 'chat',
  classification_extraction: 'classification/extraction',
  summarisation: 'summarisation',
  code_generation: 'code generation',
  rag_qa: 'RAG/Q&A',
  agentic: 'agentic/multi-step',
};

export const QUALITY_LABELS: Record<QualityReq, string> = {
  must_stay_frontier: 'must stay frontier',
  good_enough: 'good enough',
  cheapest_that_works: 'cheapest that works',
};

export const TIER_LABELS: Record<Tier, string> = {
  frontier: 'frontier',
  strong: 'strong',
  efficient: 'efficient',
  basic: 'basic',
};
