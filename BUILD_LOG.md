# Build log

## Day 1 — 2026-12-15

**Hours worked:** 5

**Shipped today:** Scaffolded the Next.js 15 App Router application with strict TypeScript and Tailwind; configured Vitest and GitHub Actions CI. Added core workload/intake/lead types, Zod schemas, the 17-model catalog with source and price-status metadata, tier mappings, assumptions, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, and the first catalog test. Used external AI tools for research and drafting, then reviewed the sources and implementation decisions myself.

**Learned:** Provider price pages are inconsistent, so models need price provenance and recheck status. Early tier and lever choices needed explicit rules to avoid overlap and misleading verdicts.

**Stuck on:** A few prices and benchmark placements still needed rechecking, and CI needed to be made reproducible across Windows and Ubuntu.

**Tomorrow:** Re-verify flagged prices and tier placements, implement the cost engine and levers, and begin customer outreach.

## Day 2 — 2026-12-16

**Hours worked:** 6

**Shipped today:** Built the deterministic cost engine and five levers (`downgrade`, `routing`, `caching`, `batch`, and `committed`) in `pricing.ts`, `levers.ts`, `cost-engine.ts`, `recommend.ts`, `format.ts`, and `labels.ts`. Replaced hand-picked tiers with a stated benchmark-based rule, added cache minimum metadata, `TESTS.md`, and extensive engine tests including the no-double-counting case. Used AI tools for research and code drafting, then reviewed and tested the result.

**Learned:** Modeling each workload as plan state with one cost function makes lever savings additive and prevents double counting. Tier placement and cache minimums need to be explicit rather than assumed.

**Stuck on:** Some provider prices remained `needs_recheck`, and benchmark and peak-hour evidence still needed stronger provenance.

**Tomorrow:** Build the intake route and prompt, add database-backed rate limiting and spend controls, and send customer-conversation outreach follow-ups.

## Day 3 — 2026-12-17

**Hours worked:** 10

**Shipped today:** Implemented plain-English `/api/intake` with input limits, Zod validation, timeout handling, fallback behavior, forced structured output, Postgres-backed per-visitor rate limiting, and a global $5/day spend reservation/refund flow. Added `db/schema.sql`, environment setup notes, `PROMPTS.md`, dependency-injected failure-path tests, and live Neon/Postgres verification. Switched the intake model from `gemini-4-hydrogen` to the lower-latency `gemini-3.8-flash` free-tier configuration after measuring latency and network behavior.

**Learned:** Spend reservations must happen before an AI call and refunds are needed for failures; limiting and cap stores should fail closed. Timeout and abort races need explicit state handling.

**Stuck on:** Resolved the final live latency and DNS/IPv4 issues by selecting Gemini 3.8 Flash and configuring reliable Neon connectivity.

**Tomorrow:** Build the workload form, AI draft review step, and report view.

## Day 4 — 2026-12-18

**Hours worked:** 4

**Shipped today:** Completed the main product loop: browser-persisted workload form, plain-English AI intake box, review step for estimated fields, and report generation/view. Added `/api/report`, `/r/[id]`, headline metrics, lever chart, per-workload breakdown, recommendations, assumptions, and report validation. Ran a production build and database checks and added tests. An informal customer chat informed two input areas: retried requests and re-sent chat history.

**Learned:** String-preserving form state plus final conversion gives better validation; saved state must be revalidated; readable text and HTML bars are enough for this report. The customer chat with Krishna Kumar at Ivanti was also consistent with the need for clear estimates and engineering-lead ownership of bills.

**Stuck on:** The remaining work was lead capture/email, an OG share image, deployment, Lighthouse, screenshots, and final documentation.

**Tomorrow:** Complete lead capture/email and share assets, deploy, run Lighthouse, and prepare project evidence.

## Day 5 — 2026-12-19

**Hours worked:** 5

**Shipped today:** Fixed CI by aligning the committed branch and working tree, corrected savings percentage reporting, continued customer outreach, and completed documentation and README work in preparation for final delivery.

**Learned:** CI can pass locally and still look incomplete remotely unless the committed branch contains the same files and fixes. Outreach is separate from product polish and reliable reporting.

**Stuck on:** Customer discovery was constrained by NDA/security policies and non-responses.

**Tomorrow:** Finish lead capture, email delivery, share assets, deployment, Lighthouse, demo evidence, and submission.

## Day 6 — 2026-12-20

**Hours worked:** 8

**Shipped today:** Completed lead capture and Resend report-email delivery; stored leads and applied abuse controls. Added report sharing (copy/X/LinkedIn), generated the `1200×630` OG share image, added Open Graph/Twitter tags, and completed the Vercel production deployment at `https://trimline-ten.vercel.app`. Ran the mobile Lighthouse audit: Performance 88, Accessibility 100, Best Practices 100, SEO 100. Finished project documentation and the demo video, ran final checks, and submitted the project.

**Learned:** Resend's unverified-domain free-tier configuration only delivers to the account owner's address, not arbitrary visitor addresses. Share images must not present "Already efficient" setups as savings. Final delivery checks need to cover source, live deployment, mobile rendering, and written project narratives.

**Stuck on:** A custom Resend sending domain remained unverified, limiting free-tier delivery to the account owner's address.

**Tomorrow:** Nothing remains; submission is complete.

## Customer discovery alignment

Across Dec 15-Dec 20, 6 people were contacted across LinkedIn and developer groups. One informal chat occurred with Krishna Kumar, Associate Software Engineer (product design and rapid prototyping) at Ivanti, on Dec 18 (~15 minutes). The chat is documented in `CUSTOMER_CONVERSATIONS.md`; internal spend and architecture details were not disclosed.
