# Model tiers

## The rule
A model's tier is a band on the **Artificial Analysis Intelligence Index v5**:

| Tier | AA Index v5 | Meets requirement |
|---|---|---|
| frontier | 55 or higher | must_stay_frontier, good_enough, cheapest_that_works |
| strong | 40 to 54 | good_enough, cheapest_that_works |
| efficient | 20 to 39 | cheapest_that_works |
| basic | below 20, **or no published score** | none (never a recommendation target) |

Rules that follow from this:
1. **We only claim a tier we can cite.** A model with no published score is `basic`.
2. `basic` models are never recommended and never used as a routing target (routing floor is `efficient`).
3. Task-specific placements differ from the overall band only where a task-specific source exists.
4. The thresholds (55 / 40 / 20) are my judgment. 55 means "within about 10 points of the top score (65)". They are one-line constants to change if the reviewer disagrees.

## Evidence (retrieved 2026-12-16)
Primary source: https://artificialanalysis.ai/leaderboards/models
**I could not open artificialanalysis.ai directly.** The scores below are as reported by third-party trackers that reproduce the Artificial Analysis index. They must be re-confirmed on the primary site (Day 3).

| Model | Score | Tier | Source (tracker reproducing AA) |
|---|---|---|---|
| GPT-6.3 Astra | 64 | frontier | https://www.flowerclaw.tech/en/ai-models/leaderboard |
| Gemini 4 Neon | 62 (61.5 on another tracker) | frontier | https://aiverso.net/compare/artificial-analysis-intelligence-index-v5 |
| Gemini 4 Carbon | 60 | frontier | https://aiverso.net/compare/artificial-analysis-intelligence-index-v5 |
| Claude Opus 5.5 | 59 (59.1) | frontier | https://llmleaderboard.com/benchmarks/artificial-analysis-intelligence-index |
| GPT-6.2 Sol | 57 (55.6 on another tracker; both >= 55) | frontier | https://aiverso.net/compare/artificial-analysis-intelligence-index-v5 , https://airacescoreboard.com/aa-index/ |
| Claude Sonnet 5.5 | 56 on **v4.3.2** (Opus 5.5 is 57.6 on the same version) | frontier | https://www.benchleader.com/benchmarks/aa_intelligence_index |
| Gemini 4 Hydrogen | 54 | strong | https://aiverso.net/compare/artificial-analysis-intelligence-index-v5 |
| DeepSeek V4.1 Flash | 32 | efficient | https://aiverso.net/compare/artificial-analysis-intelligence-index-v5 |
| Mistral Large 4 | 26 (23.1 on another tracker) | efficient | https://aiverso.net/compare/artificial-analysis-intelligence-index-v5 |
| DeepSeek V4 Pro | 23.1 (an older "0813" snapshot) | efficient | https://airacescoreboard.com/aa-index/ |

Task-specific placements:
- **Mistral Large 4, code_generation and agentic: strong.** It scores 48 on the AA Coding Agent Index v2.0 (the 40 to 54 band): https://dervity.com/llm-leaderboard
- **Claude Haiku 5.5, classification_extraction: strong.** Provider documentation positions Haiku 5.5 for classification, extraction and routing: https://platform.claude.com/docs/en/about-claude/pricing . This is documentation, not a benchmark, so it is capped at `strong` (never frontier).

No published score found, therefore `basic` for every task: Claude Haiku 5.5 (other tasks), GPT-6 Luna, Mistral Small 4, Ministral 3 3B, gpt-oss-120B, Llama 3.3 70B, Llama 3.1 8B.

## Where I had to use judgment
1. **Band thresholds** (55 / 40 / 20), as above.
2. **Sonnet 5.5 is scored on an older index version** (v4.3.2, 56 vs Opus 57.6). Same-version ratio is 0.97, so it is placed frontier. Its v5 score was not retrieved.
3. **DeepSeek V4 Pro (23.1) scores below V4.1 Flash (32)** because the Pro figure is an older snapshot. Treated as the evidence says; to be re-checked.
4. **One overall index is not a task benchmark.** For easy tasks such as classification, lower-tier models are probably fine. Using the overall band means Trimline **under-claims savings on easy tasks** rather than over-claiming. That is deliberate: a shareable report must not recommend a model we cannot defend.
5. **Gemini 4 slots**: Carbon is the flagship slot because Google positions it as its strongest reasoning model, even though Neon scores higher (62 vs 60).
6. **Unscored means basic** penalises good small models (Haiku 5.5, Luna, gpt-oss-120B) until scores are found. This is a known gap, tracked for Day 3.
