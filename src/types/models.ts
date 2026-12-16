export const PROVIDERS = ['openai', 'anthropic', 'google', 'mistral', 'deepseek', 'groq'] as const;
export type Provider = (typeof PROVIDERS)[number];

export const MODEL_IDS = [
  'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5',
  'gpt-6.3-astra', 'gpt-6.2-sol', 'gpt-6-luna',
  'gemini-4-carbon', 'gemini-4-neon', 'gemini-4-hydrogen',
  'mistral-large-4', 'mistral-small-4', 'ministral-3-3b',
  'deepseek-v4-pro', 'deepseek-flash',
  'gpt-oss-120b', 'llama-3.3-70b', 'llama-3.1-8b',
] as const;
export type ModelId = (typeof MODEL_IDS)[number];

export type ModelClass = 'flagship' | 'mid' | 'small';

/** Quality tiers, best first. Per-task placements live in data/tiers.ts. */
export const TIERS = ['frontier', 'strong', 'efficient', 'basic'] as const;
export type Tier = (typeof TIERS)[number];
export const TIER_RANK: Record<Tier, number> = { frontier: 3, strong: 2, efficient: 1, basic: 0 };

export type PriceStatus = 'verified' | 'needs_recheck';

export interface CachePricing {
  supported: boolean;
  /** USD per 1M cached input tokens read. Null only when unsupported. */
  readPer1M: number | null;
  /** USD per 1M tokens written to cache. Null = no separate write fee (billed as normal input). */
  writePer1M: number | null;
  /** Hourly storage fee per 1M cached tokens (Gemini explicit caching). Ignored in v1; see notes. */
  storagePer1MPerHour?: number;
  /** Smallest cacheable prefix in tokens. Missing = CACHE_MIN_PREFIX_TOKENS default (an assumption). */
  minPrefixTokens?: number;
}

export interface BatchPricing {
  supported: boolean;
  /** Fraction off list price, e.g. 0.5 = 50% off. */
  discount: number;
  /** True if cached reads get the batch discount too. False = cache read price unchanged in batch. */
  stacksWithCache: boolean;
}

export interface ModelSpec {
  id: ModelId;
  provider: Provider;
  name: string;
  apiName: string;
  class: ModelClass;
  inputPer1M: number;
  outputPer1M: number;
  cache: CachePricing;
  batch: BatchPricing;
  priceStatus: PriceStatus;
  sourceUrl: string;
  checkedOn: string; // YYYY-MM-DD
  notes?: string;
}
