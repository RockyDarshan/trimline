import type { ModelId, Tier } from '@/types/models';
import type { TaskType } from '@/types/workload';

export type TierMap = Record<TaskType, Tier>;

const tiers = (base: Tier, overrides: Partial<TierMap> = {}): TierMap => ({
  chat: base,
  classification_extraction: base,
  summarisation: base,
  code_generation: base,
  rag_qa: base,
  agentic: base,
  ...overrides,
});

/**
 * RULE (full evidence table in MODEL_TIERS.md): a model's tier is a band on the Artificial
 * Analysis Intelligence Index v5 -- frontier >= 55, strong 40-54, efficient 20-39, basic < 20.
 * A model with NO published score is 'basic'. We only claim a tier we can cite.
 * Task overrides exist only where a task-specific source says so.
 */
export const TIERS_BY_MODEL: Record<ModelId, TierMap> = {
  // Scored (AA v5 unless noted)
  'claude-opus-5-5': tiers('frontier'), // 59
  'claude-sonnet-5-5': tiers('frontier'), // 56 on v4.3.2 (Opus 57.6 on the same version); v5 score not retrieved
  'gpt-6.3-astra': tiers('frontier'), // 64
  'gpt-6.2-sol': tiers('frontier'), // 57 (another tracker shows 55.6; both >= 55)
  'gemini-4-carbon': tiers('frontier'), // 60
  'gemini-4-neon': tiers('frontier'), // 62
  'gemini-4-hydrogen': tiers('strong'), // 54
  'deepseek-flash': tiers('efficient'), // 32
  'deepseek-v4-pro': tiers('efficient'), // 23.1 (an older 0813 snapshot; current score not found)
  // Mistral Large 4: 26 overall, but 48 on the AA Coding Agent Index v2.0 -> strong for code/agentic
  'mistral-large-4': tiers('efficient', { code_generation: 'strong', agentic: 'strong' }),

  // No published score found: basic. Haiku 5.5 / classification is the one provider-documented placement.
  'claude-haiku-5-5': tiers('basic', { classification_extraction: 'strong' }),
  'gpt-6-luna': tiers('basic'),
  'mistral-small-4': tiers('basic'),
  'ministral-3-3b': tiers('basic'),
  'gpt-oss-120b': tiers('basic'),
  'llama-3.3-70b': tiers('basic'),
  'llama-3.1-8b': tiers('basic'),
};
