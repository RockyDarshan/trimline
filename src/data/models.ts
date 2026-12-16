import type { ModelSpec } from '@/types/models';

const CHECKED = '2026-12-15';
const CHECKED_D2 = '2026-12-16';
const noCache = { supported: false, readPer1M: null, writePer1M: null } as const;
const noBatch = { supported: false, discount: 0, stacksWithCache: false } as const;

export const MODELS: ModelSpec[] = [
  // ---------- Anthropic (official page, verified) ----------
  {
    id: 'claude-opus-5-5', provider: 'anthropic', name: 'Claude Opus 5.5', apiName: 'claude-opus-5-5', class: 'flagship',
    inputPer1M: 4, outputPer1M: 20,
    cache: { supported: true, readPer1M: 0.2, writePer1M: 5 }, // 5-min write = 1.25x input
    batch: { supported: true, discount: 0.5, stacksWithCache: true },
    priceStatus: 'verified', sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing', checkedOn: CHECKED,
    notes: 'Judgment call: Claude Fable 5.2 ($8/$40) sits above Opus; Opus chosen as the flagship most teams actually deploy.',
  },
  {
    id: 'claude-sonnet-5-5', provider: 'anthropic', name: 'Claude Sonnet 5.5', apiName: 'claude-sonnet-5-5', class: 'mid',
    inputPer1M: 2, outputPer1M: 10,
    cache: { supported: true, readPer1M: 0.1, writePer1M: 2.5 },
    batch: { supported: true, discount: 0.5, stacksWithCache: true },
    priceStatus: 'verified', sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing', checkedOn: CHECKED,
  },
  {
    id: 'claude-haiku-5-5', provider: 'anthropic', name: 'Claude Haiku 5.5', apiName: 'claude-haiku-5-5', class: 'small',
    inputPer1M: 0.1, outputPer1M: 0.5,
    cache: { supported: true, readPer1M: 0.01, writePer1M: 0.125 },
    batch: { supported: true, discount: 0.5, stacksWithCache: true },
    priceStatus: 'verified', sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing', checkedOn: CHECKED,
    notes: 'Prices apply to prompts up to 100K tokens; above that the page lists $0.50/$2.50. Engine v1 uses the <=100K rate.',
  },

  // ---------- OpenAI (official page, verified) ----------
  {
    id: 'gpt-6.3-astra', provider: 'openai', name: 'GPT-6.3 Astra', apiName: 'gpt-6.3-astra', class: 'flagship',
    inputPer1M: 8, outputPer1M: 40,
    cache: { supported: true, readPer1M: 0.4, writePer1M: null },
    batch: { supported: true, discount: 0.5, stacksWithCache: true },
    priceStatus: 'verified', sourceUrl: 'https://developers.openai.com/api/docs/pricing', checkedOn: CHECKED,
    notes: 'Short-context (<=272K) rates. Page also lists optional 30m/12h explicit cache-write prices (1.25x/2.5x input); automatic caching assumed to have no write fee, confirm Day 2.',
  },
  {
    id: 'gpt-6.2-sol', provider: 'openai', name: 'GPT-6.2 Sol', apiName: 'gpt-6.2-sol', class: 'mid',
    inputPer1M: 2, outputPer1M: 10,
    cache: { supported: true, readPer1M: 0.1, writePer1M: null },
    batch: { supported: true, discount: 0.5, stacksWithCache: true },
    priceStatus: 'verified', sourceUrl: 'https://developers.openai.com/api/docs/pricing', checkedOn: CHECKED,
    notes: 'Judgment call: gpt-6.1-terra ($1/$5) also sits between Sol and Luna; Sol chosen as mid.',
  },
  {
    id: 'gpt-6-luna', provider: 'openai', name: 'GPT-6 Luna', apiName: 'gpt-6-luna', class: 'small',
    inputPer1M: 0.1, outputPer1M: 0.5,
    cache: { supported: true, readPer1M: 0.01, writePer1M: null },
    batch: { supported: true, discount: 0.5, stacksWithCache: true },
    priceStatus: 'verified', sourceUrl: 'https://developers.openai.com/api/docs/pricing', checkedOn: CHECKED,
  },

  // ---------- Google Gemini 4 (read from several third-party trackers dated Dec 2026; official page copy not retrievable) ----------
  {
    id: 'gemini-4-carbon', provider: 'google', name: 'Gemini 4 Carbon', apiName: 'gemini-4-carbon', class: 'flagship',
    inputPer1M: 4, outputPer1M: 20,
    cache: { supported: true, readPer1M: 0.2, writePer1M: null, minPrefixTokens: 4096 },
    batch: { supported: true, discount: 0.5, stacksWithCache: false }, // cached-batch price not found; assume no stacking
    priceStatus: 'needs_recheck', sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing', checkedOn: CHECKED_D2,
    notes: '$4/$20 since 2026-12-01 (introductory $2/$10 ended Nov 30). Implicit caching only, 4,096-token minimum. Scheduled 2027-01-12: cache writes billed at 1.25x input. Gemini 4 Argon is being merged into Carbon (2026-12-15) so it is not listed.',
  },
  {
    id: 'gemini-4-neon', provider: 'google', name: 'Gemini 4 Neon', apiName: 'gemini-4-neon', class: 'mid',
    inputPer1M: 3, outputPer1M: 15,
    cache: { supported: true, readPer1M: 0.15, writePer1M: null, minPrefixTokens: 4096 },
    batch: { supported: true, discount: 0.5, stacksWithCache: false },
    priceStatus: 'needs_recheck', sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing', checkedOn: CHECKED_D2,
    notes: 'Judgment call: Neon scores higher than Carbon on the AA index (62 vs 60) but Google positions Carbon as its strongest reasoning model, so Carbon is the flagship slot.',
  },
  {
    id: 'gemini-4-hydrogen', provider: 'google', name: 'Gemini 4 Hydrogen', apiName: 'gemini-4-hydrogen', class: 'small',
    inputPer1M: 1.5, outputPer1M: 7.5,
    cache: { supported: true, readPer1M: 0.075, writePer1M: null, minPrefixTokens: 4096 },
    batch: { supported: true, discount: 0.5, stacksWithCache: false },
    priceStatus: 'needs_recheck', sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing', checkedOn: CHECKED_D2,
    notes: 'Only Gemini 4 model with a free tier.',
  },

  // ---------- Mistral (official docs; two copies disagree on Large 4 and Small 4) ----------
  {
    id: 'mistral-large-4', provider: 'mistral', name: 'Mistral Large 4', apiName: 'mistral-large-4', class: 'flagship',
    inputPer1M: 0.7, outputPer1M: 2.1,
    cache: { supported: true, readPer1M: 0.07, writePer1M: null },
    batch: { supported: true, discount: 0.5, stacksWithCache: false }, // 50% batch from older mistral.ai pricing copy; cache stacking unknown, assume no
    priceStatus: 'needs_recheck', sourceUrl: 'https://docs.mistral.ai/inference/pricing', checkedOn: CHECKED,
    notes: 'Another copy of the same docs page lists $1.36/$4.18 (cache $0.14). A third-party article says the lower figure was a launch promo.',
  },
  {
    id: 'mistral-small-4', provider: 'mistral', name: 'Mistral Small 4', apiName: 'mistral-small-latest', class: 'mid',
    inputPer1M: 0.15, outputPer1M: 0.6,
    cache: noCache,
    batch: { supported: true, discount: 0.5, stacksWithCache: false },
    priceStatus: 'needs_recheck', sourceUrl: 'https://docs.mistral.ai/inference/pricing', checkedOn: CHECKED,
    notes: 'mistral.ai/pricing showed $0.10/$0.30 for this model; docs show $0.15/$0.60. Docs used. Medium 3.5 ($1.5/$7.5) is priced above Large 4, so it is not a mid tier here.',
  },
  {
    id: 'ministral-3-3b', provider: 'mistral', name: 'Ministral 3 3B', apiName: 'ministral-3-3b-25-12', class: 'small',
    inputPer1M: 0.1, outputPer1M: 0.1,
    cache: noCache,
    batch: { supported: true, discount: 0.5, stacksWithCache: false },
    priceStatus: 'verified', sourceUrl: 'https://docs.mistral.ai/inference/pricing', checkedOn: CHECKED,
  },

  // ---------- DeepSeek (official page; peak rates used as conservative default) ----------
  {
    id: 'deepseek-v4-pro', provider: 'deepseek', name: 'DeepSeek V4 Pro', apiName: 'deepseek-v4-pro', class: 'flagship',
    inputPer1M: 1.32, outputPer1M: 3.96,
    cache: { supported: true, readPer1M: 0.044, writePer1M: null },
    batch: noBatch,
    priceStatus: 'verified', sourceUrl: 'https://api-docs.deepseek.com/quick_start/pricing', checkedOn: CHECKED,
    notes: 'PEAK rates. Off-peak is half ($0.66 / $1.98, cache $0.022). Peak-hour window not captured yet. No batch API found. DeepSeek has only two current models, so no mid tier.',
  },
  {
    id: 'deepseek-flash', provider: 'deepseek', name: 'DeepSeek V4.1 Flash', apiName: 'deepseek-flash', class: 'small',
    inputPer1M: 0.3, outputPer1M: 1.2,
    cache: { supported: true, readPer1M: 0.006, writePer1M: null },
    batch: noBatch,
    priceStatus: 'verified', sourceUrl: 'https://api-docs.deepseek.com/quick_start/pricing', checkedOn: CHECKED,
    notes: 'PEAK rates. Off-peak is half ($0.15 / $0.60, cache $0.003).',
  },

  // ---------- Open-weight on Groq (values read via aggregators, not the official page) ----------
  {
    id: 'gpt-oss-120b', provider: 'groq', name: 'gpt-oss-120B on Groq', apiName: 'openai/gpt-oss-120b', class: 'flagship',
    inputPer1M: 0.15, outputPer1M: 0.6,
    cache: { supported: true, readPer1M: 0.075, writePer1M: null }, // 50% off cached; assumed for 120b
    batch: { supported: true, discount: 0.5, stacksWithCache: true },
    priceStatus: 'needs_recheck', sourceUrl: 'https://console.groq.com/docs/models', checkedOn: CHECKED,
    notes: 'Open flagship slot (Llama 4 Maverick not confirmed available on a hosted provider). Prices from third-party summaries of GroqCloud docs.',
  },
  {
    id: 'llama-3.3-70b', provider: 'groq', name: 'Llama 3.3 70B on Groq', apiName: 'llama-3.3-70b-versatile', class: 'mid',
    inputPer1M: 0.59, outputPer1M: 0.79,
    cache: noCache, // caching documented for Kimi K2 and gpt-oss only; do not claim savings
    batch: { supported: true, discount: 0.5, stacksWithCache: true },
    priceStatus: 'needs_recheck', sourceUrl: 'https://console.groq.com/docs/models', checkedOn: CHECKED,
  },
  {
    id: 'llama-3.1-8b', provider: 'groq', name: 'Llama 3.1 8B on Groq', apiName: 'llama-3.1-8b-instant', class: 'small',
    inputPer1M: 0.05, outputPer1M: 0.08,
    cache: noCache,
    batch: { supported: true, discount: 0.5, stacksWithCache: true },
    priceStatus: 'needs_recheck', sourceUrl: 'https://console.groq.com/docs/models', checkedOn: CHECKED,
  },
];

export const PRICING_VERSION = CHECKED_D2;
