# Model tiers

## The rule

A model's tier is a band on the **Artificial Analysis Intelligence Index v5**:

| Tier      | AA Index v5                         | Meets requirement                                    |
| --------- | ----------------------------------- | ---------------------------------------------------- |
| frontier  | 55 or higher                        | must_stay_frontier, good_enough, cheapest_that_works |
| strong    | 40 to 54                            | good_enough, cheapest_that_works                     |
| efficient | 20 to 39                            | cheapest_that_works                                  |
| basic     | below 20, **or no published score** | none (never a recommendation target)                 |

Rules that follow from this:

1. **We only claim a tier we can cite.** A model with no published score is `basic`.
2. `basic` models are never recommended and never used as a routing target (routing floor is `efficient`).
3. Task-specific placements differ from the overall band only where a task-specific source exists.
4. The thresholds (55 / 40 / 20) are my judgment. 55 means "within about 10 points of the top score (65)". They are one-line constants to change if the reviewer disagrees.

## Evidence (confirmed 2026-12-16)

Primary source: https://artificialanalysis.ai/leaderboards/models (Artificial Analysis Intelligence Index v5.0.2)

| Model               | Score             | Tier      | Source                                            |
| ------------------- | ----------------- | --------- | ------------------------------------------------- |
| GPT-6.3 Astra       | 64                | frontier  | https://artificialanalysis.ai/leaderboards/models |
| Gemini 4 Neon       | 62                | frontier  | https://artificialanalysis.ai/leaderboards/models |
| Gemini 4 Carbon     | 60                | frontier  | https://artificialanalysis.ai/leaderboards/models |
| Claude Opus 5.5     | 59                | frontier  | https://artificialanalysis.ai/leaderboards/models |
| GPT-6.2 Sol         | 57                | frontier  | https://artificialanalysis.ai/leaderboards/models |
| Claude Sonnet 5.5   | 55                | frontier  | https://artificialanalysis.ai/leaderboards/models |
| Gemini 4 Hydrogen   | 54                | strong    | https://artificialanalysis.ai/leaderboards/models |
| DeepSeek V4.1 Flash | 41                | strong    | https://artificialanalysis.ai/leaderboards/models |
| Claude Haiku 5.5    | 37                | efficient | https://artificialanalysis.ai/leaderboards/models |
| GPT-6 Luna          | 28                | efficient | https://artificialanalysis.ai/leaderboards/models |
| Mistral Large 4     | 26                | efficient | https://artificialanalysis.ai/leaderboards/models |
| DeepSeek V4 Pro     | 23                | efficient | https://artificialanalysis.ai/leaderboards/models |
| Mistral Small 4     | 4                 | basic     | https://artificialanalysis.ai/leaderboards/models |
| gpt-oss-120B        | 4                 | basic     | https://artificialanalysis.ai/leaderboards/models |
| Ministral 3 3B      | not scored (`--`) | basic     | https://artificialanalysis.ai/leaderboards/models |
| Llama 3.3 70B       | not scored (`--`) | basic     | https://artificialanalysis.ai/leaderboards/models |
| Llama 3.1 8B        | not listed        | basic     | https://artificialanalysis.ai/leaderboards/models |

Task-specific placements:

- **Mistral Large 4, code_generation and agentic: strong.** It scores 48 on the AA Coding Agent Index v2.0 (the 40 to 54 band): https://dervity.com/llm-leaderboard
- **Claude Haiku 5.5, classification_extraction: strong.** Provider documentation positions Haiku 5.5 for classification, extraction and routing: https://platform.claude.com/docs/en/about-claude/pricing . This is documentation, not a benchmark, so it is capped at `strong` (never frontier).

## Where I had to use judgment

1. **Band thresholds** (55 / 40 / 20), as above.
2. **DeepSeek V4 Pro (23) scores below V4.1 Flash (41)** on the current v5.0.2 leaderboard. Treated as the evidence says.
3. **One overall index is not a task benchmark.** For easy tasks such as classification, lower-tier models are probably fine. Using the overall band means Trimline **under-claims savings on easy tasks** rather than over-claiming. That is deliberate: a shareable report must not recommend a model we cannot defend.
4. **Gemini 4 slots**: Carbon is the flagship slot because Google positions it as its strongest reasoning model, even though Neon scores higher (62 vs 60).
5. **Unscored means basic** keeps Ministral 3 3B, Llama 3.3 70B, and Llama 3.1 8B at `basic` until v5 scores are published.
6. **Claude Sonnet 5.5 scores exactly 55**, on the frontier threshold. A one-point change would move it to strong, so its placement is borderline.
7. **Scores are for each model's highest-effort reasoning variant** (Max, High or Xhigh on the leaderboard). A model used with less reasoning effort may score lower, so a tier can overstate quality at the default settings. Trimline's tiers describe each model's best case.
