# Tests

Run everything: `npm test` (Vitest). Run one file: `npx vitest run tests/cost-engine.test.ts`.
CI (`.github/workflows/ci.yml`) runs lint, `tsc --noEmit` and `npm test` on every push to main.

## tests/cost-engine.test.ts (13 tests, cost engine)
1. computes the baseline from published per-token prices (hand-checked: Sonnet 5.5, 1M requests, 1,000 in / 500 out = $7,000)
2. chains the levers: each step starts where the last ended, savings never negative, and savings sum exactly to baseline minus optimised
3. **does not double count**: pricing every lever against the original model and adding the savings exceeds 100% of spend (impossible); the chained engine stays below the baseline and below that naive sum, and caching saves less on the recommended model than it would on the replaced one
4. never recommends a price increase, even when the current model is below the requested tier
5. keeps must_stay_frontier traffic at the frontier tier and never routes it down
6. routes the documented 70% share for good_enough
7. skips caching below the model's minimum prefix (Gemini 4: 4,096 tokens) or when the model has no cache; applies it when eligible
8. applies batch only where the provider supports it, and exactly 50% where it does
9. calls an already-optimal setup efficient and does not count the Meterline discount as savings
10. decides the verdict from the documented thresholds ($50, $1,000, 5%)
11. is deterministic, and totals are internally consistent (annual = 12 x monthly; lever totals add up)
12. flags unverified prices only when a needs_recheck model is involved
13. returns up to three options that all meet the requirement, cheapest first

Mutation-checked: deliberately breaking the engine (cumulative savings, removing the no-price-increase guard, routing frontier traffic, applying the committed discount first) makes the tests above fail.

## tests/intake-schema.test.ts (7 tests, validation of LLM output and inputs)
1. accepts well-formed intake output and keeps which fields were inferred
2. turns an unrecognised model name into null instead of failing the whole intake
3. rejects invented task types, out-of-range shares and negative volumes
4. rejects empty output, missing fields, more than 10 lines, and non-object output
5. enforces the 1,000-character input cap (and a minimum length) before any LLM call
6. rejects a reviewed workload line with an unknown model or unknown source key
7. normalises lead emails and rejects bots that fill the honeypot field

## tests/catalog.test.ts (5 tests, data integrity)
1. one spec per model id
2. all six providers covered
3. a tier for every model and task type
4. positive prices, https source URL and a check date on every model
5. cache support always has a read price; batch support always has a discount

Total: 25 tests.
