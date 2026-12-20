# Dev log

The detailed day-by-day record, with hours, is in [BUILD_LOG.md](BUILD_LOG.md). This is the short version.

| Date   | What happened                                                                                                                        |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Dec 15 | Scaffold, types, schemas, 17-model catalog with price sources, CI (four failed runs fixed)                                           |
| Dec 16 | Cost engine (five levers, no double counting), tiers from a public benchmark, 25 tests                                               |
| Dec 17 | AI intake: rate limit, $5/day cap, timeout, fallback; model latency problem found and fixed                                          |
| Dec 18 | Workload form, review step, report page, retry and chat-history inputs from a customer chat                                          |
| Dec 19 | CI fix, README, customer outreach                                                                                                    |
| Dec 20 | Lead capture, emailed report link, share image, Vercel deployment, Lighthouse audit, documents, demo video, final checks, submission |

## Reversed decisions

- Hand-picked quality tiers replaced by a rule on the Artificial Analysis index.
- Claude Haiku for intake replaced by Google's free Gemini tier, then one Gemini model by another after measuring latency.

## What I would do with more time

Real conversations with more users, price-change alerts, and importing usage from a provider export.
