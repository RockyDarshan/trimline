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
 * PROVISIONAL placements. See MODEL_TIERS.md: only Haiku 5.5 / classification has a
 * provider-docs citation today; everything else is judgment pending benchmark snapshots.
 */
export const TIERS_BY_MODEL: Record<ModelId, TierMap> = {
  "claude-opus-5-5": tiers("frontier"),
  "claude-sonnet-5-5": tiers("strong", {
    classification_extraction: "frontier",
  }),
  "claude-haiku-5-5": tiers("strong", {
    classification_extraction: "frontier",
    code_generation: "efficient",
    agentic: "efficient",
  }),

  "gpt-6.3-astra": tiers("frontier"),
  "gpt-6.2-sol": tiers("strong", { classification_extraction: "frontier" }),
  "gpt-6-luna": tiers("efficient", {
    classification_extraction: "strong",
    agentic: "basic",
  }),

  "gemini-3.1-pro": tiers("frontier"),
  "gemini-3.5-flash": tiers("strong", {
    classification_extraction: "frontier",
  }),
  "gemini-3.1-flash-lite": tiers("efficient", {
    classification_extraction: "strong",
    agentic: "basic",
  }),

  "mistral-large-4": tiers("strong"),
  "mistral-small-4": tiers("efficient", {
    classification_extraction: "strong",
    agentic: "basic",
  }),
  "ministral-3-3b": tiers("basic", { classification_extraction: "efficient" }),

  "deepseek-v4-pro": tiers("strong"),
  "deepseek-flash": tiers("strong", { agentic: "efficient" }),

  "gpt-oss-120b": tiers("strong", { agentic: "efficient" }),
  "llama-3.3-70b": tiers("efficient", { agentic: "basic" }),
  "llama-3.1-8b": tiers("basic", { classification_extraction: "efficient" }),
};
