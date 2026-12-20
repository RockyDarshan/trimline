# Architecture

## System diagram

```mermaid
flowchart LR
  V[Visitor browser<br/>form saved in localStorage] -->|description, max 1,000 chars| I[POST /api/intake]
  I --> L[(Postgres: rate_limits,<br/>daily_spend)]
  I -->|forced function call, 8 s timeout| G[Gemini API]
  G -->|draft lines| I
  I -->|validated draft, inferred fields marked| V
  V -->|reviewed workload lines| R[POST /api/report]
  R --> E[Cost engine<br/>pure TypeScript]
  E --> D[(Postgres: reports)]
  R -->|report id| V
  V --> P[GET /r/id<br/>server-rendered report]
  P --> D
  P --> O[opengraph-image<br/>1200x630 PNG]
  V -->|email, optional details| LD[POST /api/lead]
  LD --> L
  LD --> D2[(Postgres: leads)]
  LD --> M[Resend email<br/>link to report]
```

## Data flow: plain English to final report

1. **Describe.** The visitor types a sentence. The browser sends it to `/api/intake` only if they press the AI button; the manual form never calls an AI.
2. **Guard rails first.** The server checks length (10 to 1,000 characters), the visitor's rate limit, region (EEA, UK and Switzerland are routed to the manual form while the key is on a free tier) and the global spend cap. Worst-case cost is reserved before the model is called and refunded down to the real cost afterwards.
3. **Extract.** One Gemini call with a forced function call returns draft workload lines. Zod validates every field. Anything invalid, slow, truncated or empty becomes a message that sends the visitor to the form.
4. **Review.** Draft lines fill the form. Guessed values are marked "Estimated" and the visitor must confirm them before calculating.
5. **Calculate.** `/api/report` validates again, runs the engine, and stores the result as one JSON document under a random 10-character id. The engine is plain arithmetic with no LLM: retries and chat history first, then five levers in a fixed order (cheaper model, routing, caching, batch, Meterline discount), each priced as cost(before) minus cost(after).
6. **Share and save.** `/r/<id>` renders the stored report on the server, with a generated preview image. A visitor may leave an email to get the link, and big savers may ask for a call.

## Why this stack

- **Next.js (App Router) with TypeScript.** One codebase for pages and API routes, server rendering for report pages (fast first paint, link previews that work), and strict types across form, API and engine. React is only needed where there is interaction (form, forms for email); results are server components with no client JavaScript.
- **Tailwind.** Small, consistent styling with no custom design system to maintain.
- **Zod.** One place that defines what valid data is, used for the form, the API, the LLM output and saved browser state.
- **Postgres (Neon).** Serverless functions share no memory, so rate limits, the spend cap, reports and leads need a real shared store. One database keeps it simple.
- **Vitest.** Fast tests; the cost engine and every API flow take their dependencies as arguments, so they run without a network.
- **Resend.** Simple HTTP email API with a free allowance; called with plain `fetch`, so there is no SDK to maintain.

## How LLM cost and latency are kept bounded

- The LLM is used once, to read a sentence. It never sees prices and never writes explanations.
- Input is capped at 1,000 characters and output at a fixed token budget; the call has an 8-second timeout.
- A global daily cap of at most $5 is enforced in the database. Money is reserved before the call, so many simultaneous visitors cannot overshoot it. The cap counts calls at list price even on a free key.
- Each visitor is limited to 10 AI intakes an hour and 30 a day. If the limiter or cap store is unreachable the endpoint refuses to call the model (fail closed).
- If anything fails, the manual form still works, so a down or exhausted LLM never blocks a report.

## What I would change for 10,000 reports a day

- Move rate-limit counters and the spend cap to Redis (for example Upstash). Postgres handles this today, but every request pays a few database round trips.
- Put the Neon pooled connection string in front of the database and add read caching for `/r/<id>`; reports never change after creation, so they can be cached at the CDN for a long time, as can the preview image.
- Queue emails (for example a background job with retries) instead of sending inside the request, and move to a verified sending domain with a paid plan.
- Add a catalog of prices refreshed by a scheduled job with alerts when a provider page changes, instead of hand-checked files, and email people whose savings changed (the price-drop signup already stores who to tell).
- Add real monitoring: error tracking, p95 latency per route, and an alert on the daily cap reaching 80%.
- Store reports in a normalised table once there is a need to query across them (for example average savings by model).
