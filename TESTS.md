# Tests

Run everything: `npm test` (Vitest). Run one file: `npx vitest run tests/intake-flow.test.ts`.
CI (`.github/workflows/ci.yml`) runs lint, `npm run typecheck` and `npm test` on every push to main.
No test needs a network connection, a database or an API key: the LLM, rate limiter and spend store are replaced by fakes.

## tests/cost-engine.test.ts (13 tests, cost engine)
1. computes the baseline from published per-token prices (hand-checked: Sonnet 5.5, 1M requests, 1,000 in / 500 out = $7,000)
2. chains the levers: each step starts where the last ended, savings never negative, and savings sum exactly to baseline minus optimised
3. **does not double count**: pricing every lever against the original model and adding the savings exceeds 100% of spend (impossible); the chained engine stays below the baseline and below that naive sum, and caching saves less on the recommended model than it would on the replaced one
4. never recommends a price increase, even when the current model is below the requested tier
5. keeps must_stay_frontier traffic at the frontier tier and never routes it down
6. routes the documented 70% share for good_enough
7. skips caching below the model's minimum prefix or when the model has no cache; applies it when eligible
8. applies batch only where the provider supports it, and exactly 50% where it does
9. calls an already-optimal setup efficient and does not count the Meterline discount as savings
10. decides the verdict from the documented thresholds ($50, $1,000, 5%)
11. is deterministic, and totals are internally consistent
12. flags unverified prices only when a needs_recheck model is involved
13. returns up to three options that all meet the requirement, cheapest first

## tests/intake-schema.test.ts (7 tests, validation of LLM output and inputs)
1. accepts well-formed intake output and keeps which fields were inferred
2. turns an unrecognised model name into null instead of failing the whole intake
3. rejects invented task types, out-of-range shares and negative volumes
4. rejects empty output, missing fields, more than 10 lines, and non-object output
5. enforces the 1,000-character input cap (and a minimum length)
6. rejects a reviewed workload line with an unknown model or unknown source key
7. normalises lead emails and rejects bots that fill the honeypot field

## tests/intake-flow.test.ts (14 tests, the AI intake guard rails and fallback)
1. returns validated lines and settles the reservation down to the real cost
2. rejects bad input (too short, over 1,000 chars, missing, wrong type) before any limiter, spend or LLM work
3. stops rate-limited visitors without calling the LLM or spending anything
4. pauses intake when the daily cap is reached, and the message points to the manual form
5. fails closed when the limiter or spend store is down, and when intake is disabled
6. aborts a slow LLM call at the timeout and keeps the reservation in the daily total
7. turns an LLM or network error into a manual-form fallback (error logged server-side only)
8. discards output that fails the schema, is truncated, or is not JSON
9. accepts JSON returned as fenced text, and reports an empty answer as "no workload"
10. marks inferred fields for review and forces a model choice when the model is unknown
11. keeps the worst-case reservation under $0.06, so $5/day allows over a hundred calls at once
12. blocks EEA, UK and Swiss visitors on the free tier before any limiter, spend or LLM work
13. allows other countries, unknown location, and everyone once the key is on a paid tier
14. tells visitors where their text goes (privacy notice)

## tests/spend-cap.test.ts (4 tests, the $5/day cap)
1. never lets total spend pass the cap with 10,000 concurrent reservation attempts
2. refunds unused reservation, never goes below zero, and resets on a new UTC day
3. clamps any configured cap to the $5 hard cap and ignores invalid values
4. refuses a single reservation larger than the whole cap

## tests/rate-limit.test.ts (4 tests, per-visitor limits)
1. allows the hourly limit, blocks the next request, and reports when to retry
2. resets in the next window and keeps visitors independent
3. enforces the daily limit across hourly windows
4. aligns windows to the clock and stores a salted hash of the IP, not the IP

## tests/intake-prompt.test.ts (8 tests, prompt and function schema)
1. keeps the function-schema enums identical to the code constants (no drift)
2. forces the function call, caps output, and sets no temperature
3. uses only plain schema features: no null in any enum, every enum is a string enum
4. turns the unknown-model sentinel into null when validating
5. wraps user text as data and cannot be tricked into closing the wrapper tag
6. never asks the model for money math or a recommendation
7. is documented verbatim in PROMPTS.md, including the output schema
8. a conforming model answer passes Zod validation

## tests/gemini.test.ts (9 tests, provider adapter)
1. calls the configured intake model and keeps the key out of the URL and body
2. pins the intake model to a dated, priced, sourced config and never to a moving alias
3. turns a function-call answer into the neutral shape, counting thinking tokens as output
4. ignores thinking text and still reads JSON returned as plain text
5. treats truncation, safety blocks and empty candidates as unusable output
6. never throws on malformed responses
7. (fetch stubbed) sends the key only in the x-goog-api-key header
8. (fetch stubbed) throws with the status and Google's error text, for server logs only
9. (fetch stubbed) refuses to call out without a key

## tests/effective-line.test.ts (4 tests, retries and re-sent history)
1. changes nothing when both are 0 or missing
2. retries add requests: 50% retried means 1.5x the baseline
3. re-sent history adds input tokens but is not part of the cacheable prefix
4. keeps the levers chained and non-negative when both are set

## tests/form-state.test.ts (10 tests, form logic and saved state)
1. reads friendly number formats (40,000, 40k, 2.5m) and rejects junk
2. turns a valid form line into a workload line (percent to fraction, source marks kept)
3. explains each problem in plain words, field by field
4. validates every line and reports errors only for the bad ones
5. keeps inferred marks, turns shares into percentages, leaves an unknown model blank
6. stops counting a value as inferred once the person edits it
7. replaces an untouched form with AI results but appends to a form in use, up to the line limit
8. round-trips through storage
9. never trusts storage: corrupt, wrong-shape, wrong-version and oversized data fall back to a blank form
10. keeps working when storage is blocked or full

## tests/report-service.test.ts (6 tests, creating a report)
1. runs the deterministic engine, saves the result with the input, returns the id
2. rejects invalid input (6 cases) with a clear message and saves nothing
3. stops visitors who create too many reports, without saving
4. says so, and keeps the form, when the database is down
5. stores no email or company anywhere in the public report
6. makes unguessable url-safe ids and rejects anything else (including SQL-looking ids)

## tests/results.test.ts (7 tests, the results page, rendered on the server)
1. shows the three headline numbers, lever chart, per-line detail and top-3 table
2. lists all five levers, with the Meterline discount labelled as an assumption
3. formats headline numbers from the report totals
4. is honest for an already-efficient setup and does not promote it as a win
5. flags models whose price is still being re-verified, and only those
6. never shows or prefills a visitor email or company on the public page
7. verdict messaging differs for each outcome

## tests/ui-a11y-copy.test.ts (6 tests, accessibility and copy limits)
1. every input and select has a label that points at it
2. error text is linked to its field and the field is marked invalid
3. estimated values are marked so they can be checked
4. the AI box shows the privacy notice and a character counter
5. headline is 10 words or fewer, subheadline 25 or fewer
6. visitors are told the AI text goes to Google and the manual form sends nothing

## tests/format.test.ts (2 tests, savings percentages never overstate)
1. rounds down, so 99.5% saved is not shown as 100%
2. shows <1% for small real amounts, 0% for none, and 100% only when everything is saved

## tests/lead-service.test.ts (12 tests, lead capture)
1. stores the lead and emails a link to the report, without company or role in the email
2. silently ignores bots that fill the hidden field: nothing stored, nothing sent
3. rejects bad input before touching any limiter or storage
4. refuses a report id that does not exist
5. limits each connection to 5 sign-ups an hour
6. limits emails to one address to 3 a day, even from different connections (no mail-bombing)
7. stays under the daily email allowance: leads are still saved, nothing more is sent
8. fails closed when the limiter or database is down, and sends nothing
9. keeps the lead and tells the truth when the email cannot be sent
10. records a price-drop signup without sending any email
11. remembers a call request only for saved reports, and acknowledges it
12. treats a repeat sign-up as a duplicate but still allows a (limited) resend

## tests/email-share-og.test.ts (10 tests, email, sharing and the share image)
1. email leads with the savings and the link
2. email does not claim savings for an efficient setup
3. email escapes anything unsafe in the link
4. sending does nothing without an API key
5. the key goes in a bearer header, never in the body
6. failures return false, never throw, and never log the key
7. share links carry the report address
8. absolute addresses are built from request headers
9. the image shows the savings figure, never claims savings for an efficient setup, never shows labels
10. renders a real 1200x630 PNG, for a report and for the fallback

## tests/lead-ui.test.ts (8 tests, what each visitor is offered)
1. a Meterline call is offered prominently only for big savings
2. an already-efficient setup gets no sales push, and a price-drop signup instead
3. share buttons appear only when the report address is known
4. every visitor can save the report
5. the lead form labels every field and keeps optional fields optional
6. the bot trap is hidden from people and screen readers
7. blank optional fields are not sent
8. server errors and network failures become plain messages

## tests/catalog.test.ts (5 tests, data integrity)
1. one spec per model id
2. all six providers covered
3. a tier for every model and task type
4. positive prices, https source URL and a check date on every model
5. cache support always has a read price; batch support always has a discount

Total: 129 tests.

## How the tests were checked
- Mutation checks: deliberately breaking the engine or the guard rails (cumulative savings, removing the no-price-increase guard, routing frontier traffic, committed discount first, removing the cap check, not failing closed, dropping the timeout flag, not clamping the cap, removing the region guard, putting the API key in the URL, not counting thinking tokens, putting null back in the enum, dropping the forced function call, edits not clearing the estimated mark, ignoring retries in the engine, trusting storage blindly) makes the matching tests fail.
- The two production SQL statements and `db/schema.sql` were run against an in-process Postgres (PGlite): upsert counting, cap enforcement at exactly the cap, refund floor at zero. That check is not part of the repo test suite.
- The reports table and its insert/select SQL were run on an in-process Postgres (PGlite). A production `next build` was run once on the Day 4 code and succeeded.
- Not tested: a real call to the Gemini API and a real Neon database; the pages in a real browser (no screenshots or Lighthouse run yet). Those need your keys; see PROMPTS.md "What I have not measured".
