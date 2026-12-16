# Pricing sources

All prices are USD per 1M tokens, list price, standard (non-priority) processing.
`status: needs_recheck` means the figure is in the engine but must be re-confirmed on the official page; the report page shows a caveat when such a model is used.

## Anthropic

- Claude Opus 5.5: input $4 / output $20 — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- Claude Sonnet 5.5: input $2 / output $10 — same URL — checked 2026-12-15
- Claude Haiku 5.5: input $0.10 / output $0.50 (prompts <=100K) — same URL — checked 2026-12-15
- Prompt caching: 5-min write = 1.25x input ($5 / $2.50 / $0.125); read $0.20 / $0.10 / $0.01 — same URL — checked 2026-12-15
- Cache minimum: 512 tokens for Opus 5.5, Sonnet 5.5, and Haiku 5.5 (https://platform.claude.com/docs/en/build-with-claude/prompt-caching) — checked 2026-12-16
- Batch: 50% off input and output; stacks with caching — same URL — checked 2026-12-15

## OpenAI

- GPT-6.3 Astra: input $8 / output $40, cached input $0.40 — https://developers.openai.com/api/docs/pricing — checked 2026-12-15
- GPT-6.2 Sol: input $2 / output $10, cached input $0.10 — same URL — checked 2026-12-15
- GPT-6 Luna: input $0.10 / output $0.50, cached input $0.01 — same URL — checked 2026-12-15
- Cache minimum: 1,024 tokens for GPT-6 models (https://developers.openai.com/api/docs/guides/prompt-caching) — checked 2026-12-16
- Batch: 50% off (Batch table, cached input also halved) — same URL — checked 2026-12-15
- Open question: page lists optional 30m/12h cache-write prices; assumed automatic caching has no write fee.

## Google Gemini 4 (status: verified)

Confirmed on the official page on 2026-12-16 (implicit caching only; no explicit cache minimum listed).

- Gemini 4 Carbon: input $4 / output $20 (from 2026-12-01; $2/$10 introductory rate ended 2026-11-30), cached input $0.20, batch $2 / $10 — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Gemini 4 Neon: input $3 / output $15, cached input $0.15, batch $1.50 / $7.50 — same URL — checked 2026-12-16
- Gemini 4 Hydrogen: input $1.50 / output $7.50, cached input $0.075, batch $0.75 / $3.75 — same URL — checked 2026-12-16
- Caching: implicit only, 4,096-token minimum. Scheduled 2027-01-12: cache writes billed at 1.25x input (not modelled yet).
- Cache minimum: 4,096 tokens (https://ai.google.dev/gemini-api/docs/caching) — checked 2026-12-16
- Gemini 4 Argon is being routed to Carbon from 2026-12-15, so it is not in the catalog.
- Trackers used for the cross-check: https://www.morphllm.com/gemini-api-pricing , https://bearly.ai/guides/gemini-api-pricing , https://www.maximem.ai/blog/gemini-api-pricing-2026 , https://cloudinsight.cc/en/blog/gemini-4-carbon-neon-hydrogen-guide

## Mistral (status: needs_recheck for Large 4 and Small 4)

- Mistral Large 4: input $0.70 / output $2.10, cached $0.07 — https://docs.mistral.ai/inference/pricing — checked 2026-12-15 (another copy shows $1.36/$4.18)
- Mistral Small 4: input $0.15 / output $0.60, no cache price — same URL — checked 2026-12-15 (mistral.ai/pricing shows $0.10/$0.30)
- Ministral 3 (3B): input $0.10 / output $0.10 — same URL — checked 2026-12-15
- Cache minimum: 64 tokens (64-token cache blocks; https://docs.mistral.ai/inference/conversations/advanced/prompt-caching) — checked 2026-12-16
- Batch: 50% off — https://mistral.ai/pricing (older copy) — checked 2026-12-15

## DeepSeek

- DeepSeek V4 Pro (peak): input $1.32 / output $3.96, cache hit $0.044 — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-15
- DeepSeek V4.1 Flash (peak): input $0.30 / output $1.20, cache hit $0.006 — same URL — checked 2026-12-15
- Cache minimum: 64 tokens (64-token disk storage unit; https://api-docs.deepseek.com/guides/kv_cache/) — checked 2026-12-16
- Off-peak is 50% of peak. Peak-hour window not yet captured. No batch API found.

## Open-weight on Groq (status: needs_recheck; read via aggregators, not the official page)

- gpt-oss-120B: input $0.15 / output $0.60 — https://console.groq.com/docs/models — checked 2026-12-15
- Llama 3.3 70B: input $0.59 / output $0.79 — same URL — checked 2026-12-15
- Llama 3.1 8B: input $0.05 / output $0.08 — same URL — checked 2026-12-15
- Cache minimum: 1,024 tokens assumed on supported models (https://console.groq.com/docs/prompt-caching) — checked 2026-12-16
- Cached input and Batch: 50% off on supported models — same URL — checked 2026-12-15
