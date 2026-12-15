# Model tiers

## Scale (per task type)

frontier > strong > efficient > basic.
User requirement → minimum tier: must_stay_frontier = frontier; good_enough = strong; cheapest_that_works = efficient.

## Evidence status (honest)

Benchmark score snapshots have NOT been captured yet (due Day 2). Placements below are provisional judgment unless a source is named.

Evidence sources to capture, per task:

- Chat: LMArena text leaderboard — https://lmarena.ai
- Code generation / agentic: SWE-bench — https://www.swebench.com ; Berkeley Function-Calling Leaderboard — https://gorilla.cs.berkeley.edu/leaderboard.html
- General cross-model comparison: Artificial Analysis — https://artificialanalysis.ai/leaderboards/models
- Provider documentation (positioning statements)

## Placements

| Model                 | Default tier | Overrides                                                     | Evidence                                                                                                                                                                                              |
| --------------------- | ------------ | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude Opus 5.5       | frontier     | none                                                          | Judgment; provider positions it for long-running agentic coding (pricing page)                                                                                                                        |
| Claude Sonnet 5.5     | strong       | classification_extraction: frontier                           | Judgment                                                                                                                                                                                              |
| Claude Haiku 5.5      | strong       | classification_extraction: frontier; code, agentic: efficient | **Classification/extraction: provider docs** — pricing page describes Haiku 5.5 for classification, extraction and routing (https://platform.claude.com/docs/en/about-claude/pricing). Rest: judgment |
| GPT-6.3 Astra         | frontier     | none                                                          | Judgment                                                                                                                                                                                              |
| GPT-6.2 Sol           | strong       | classification_extraction: frontier                           | Judgment                                                                                                                                                                                              |
| GPT-6 Luna            | efficient    | classification: strong; agentic: basic                        | Judgment                                                                                                                                                                                              |
| Gemini 3.1 Pro        | frontier     | none                                                          | Judgment (and model may be superseded)                                                                                                                                                                |
| Gemini 3.5 Flash      | strong       | classification_extraction: frontier                           | Judgment                                                                                                                                                                                              |
| Gemini 3.1 Flash-Lite | efficient    | classification: strong; agentic: basic                        | Judgment                                                                                                                                                                                              |
| Mistral Large 4       | strong       | none                                                          | Judgment                                                                                                                                                                                              |
| Mistral Small 4       | efficient    | classification: strong; agentic: basic                        | Judgment                                                                                                                                                                                              |
| Ministral 3 (3B)      | basic        | classification_extraction: efficient                          | Judgment                                                                                                                                                                                              |
| DeepSeek V4 Pro       | strong       | none                                                          | Judgment                                                                                                                                                                                              |
| DeepSeek V4.1 Flash   | strong       | agentic: efficient                                            | Judgment                                                                                                                                                                                              |
| gpt-oss-120B          | strong       | agentic: efficient                                            | Judgment                                                                                                                                                                                              |
| Llama 3.3 70B         | efficient    | agentic: basic                                                | Judgment                                                                                                                                                                                              |
| Llama 3.1 8B          | basic        | classification_extraction: efficient                          | Judgment                                                                                                                                                                                              |

## Judgment calls to resolve Day 2

1. Only Haiku 5.5 gets frontier on classification/extraction, because it is the only small model with a provider-docs statement. Luna and Flash-Lite are probably comparable; upgrade them if benchmarks support it. Until then the tool is deliberately conservative, not Anthropic-biased by design.
2. Mid-tier models are given frontier on classification/extraction on the reasoning that this task is easy for any current mid-size model. Needs a benchmark or documentation source.
3. Agentic is rated one tier lower for small models; multi-step tool use degrades fastest with model size.
4. No flagship is "weaker" than another within the frontier tier; cost differences decide among them.
