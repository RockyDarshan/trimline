# Metrics

Trimline is a lead-generation tool that most people will use a few times a year, so daily active users would mislead. What matters is whether each use produces a good lead and brings others.

## North Star
**Qualified leads per month**: people who left an email on a report showing over $1,000 a month in savings and asked for a call. It is the closest measure to what Meterline wants (a conversation with a company that has a large, inefficient workload) and it can only grow if traffic is the right people, the report is believable and the offer is clear.

## Three input metrics
1. **Report completion rate**: visitors who press Calculate and reach a report. It tells us whether the form is too hard. Target 30%.
2. **Lead capture rate on reports**: reports where someone leaves an email. It tells us whether the report is worth saving. Target 12%, with 1.5% of reports asking for a call.
3. **Share-driven visits per 100 reports**: visits that arrive on `/r/<id>` links created by someone else. It measures the growth loop. Target 20 or more.

## What to instrument first
The database already counts reports and leads. First add: page views and referrers (Vercel Web Analytics), a `utm_source` stored with each report, a counter for share-button clicks, and the share of AI-intake attempts that succeed and fall back. Then build one weekly query: visits, reports, leads, call requests by source. Nothing else until those five numbers are trustworthy.

## What number would change direction
- If after 500 reports **fewer than 5% leave an email**, the offer is wrong: change what we give (for example a one-page PDF summary) before sending more traffic.
- If **fewer than 10% of reports show over $1,000 a month**, the traffic is the wrong audience: stop broad channels and target larger spenders only.
- If **AI intake fails more than 30% of the time**, fix it or remove it, because a broken first step costs more users than it helps.
- If a month passes with **no share-driven visits**, the preview image or share text is not working: redesign the loop before anything else.
