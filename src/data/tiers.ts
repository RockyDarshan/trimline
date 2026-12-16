import type { ModelId, Tier } from "@/types/models";
import type { TaskType } from "@/types/workload";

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
  // Scored on Artificial Analysis Intelligence Index v5.0.2 (confirmed 2026-12-16)
  "claude-opus-5-5": tiers("frontier"), // 59
  "claude-sonnet-5-5": tiers("frontier"), // 55
  "gpt-6.3-astra": tiers("frontier"), // 64
  "gpt-6.2-sol": tiers("frontier"), // 57
  "gemini-4-carbon": tiers("frontier"), // 60
  "gemini-4-neon": tiers("frontier"), // 62
  "gemini-4-hydrogen": tiers("strong"), // 54
  "deepseek-flash": tiers("strong"), // 41 (DeepSeek V4.1 Flash 1214 Max)
  "deepseek-v4-pro": tiers("efficient"), // 23 (DeepSeek V4 Pro 0813 Max)
  // Mistral Large 4: 26 overall, but 48 on the AA Coding Agent Index v2.0 -> strong for code/agentic
  "mistral-large-4": tiers("efficient", {
    code_generation: "strong",
    agentic: "strong",
  }),
  // Haiku 5.5: 37 overall -> efficient; classification_extraction stays strong per provider docs
  "claude-haiku-5-5": tiers("efficient", {
    classification_extraction: "strong",
  }),
  "gpt-6-luna": tiers("efficient"), // 28 (GPT-6 Luna Max)
  "mistral-small-4": tiers("basic"), // 4 (Mistral Small 4 Reasoning)
  "gpt-oss-120b": tiers("basic"), // 4 (gpt-oss-120b High)

  // Listed without v5 score (--) or not listed on leaderboard -> basic
  "ministral-3-3b": tiers("basic"), // no v5 score (--)
  "llama-3.3-70b": tiers("basic"), // no v5 score (--)
  "llama-3.1-8b": tiers("basic"), // not listed
};
