# Customer conversations

I contacted 6 people who work with or pay for LLM APIs across LinkedIn, developer groups, and direct outreach. Most said their company's security or NDA policy does not allow them to share internal API spend or architecture details; the rest did not reply. Only 1 contact agreed to a brief informal chat. This file contains only what really happened.

## 1. Krishna Kumar

**Role and company:** Associate Software Engineer (product design and rapid prototyping) at Ivanti. **Monthly LLM spend:** Not disclosed (managed centrally by internal platform/infrastructure teams rather than individual engineers). **When and how:** Dec 18, 2026, informal peer chat, ~15 minutes.

I asked how their team picks models and estimates LLM API costs across prototyping and production workflows. He explained that developers do not manually pick a single model or calculate per-token spreadsheets themselves—instead, their setup uses an auto mode that delegates each task to a relevant model automatically based on the request, and he did not have visibility into the exact monthly billing figures.

Key takeaways from the conversation:

- Engineers building rapid prototypes rely on automatic model routing rather than hand-tuning model selection per prompt.
- Individual software engineers often do not see the raw monthly API invoice, which keeps token cost disconnected from day-to-day development.
- Because he could not share internal spend numbers or retry metrics, this conversation did not produce validated willingness-to-pay figures.

**Most surprising thing:** Even at an established software company, an engineer actively prototyping with LLMs had zero direct visibility into token costs because an auto-router handled model selection behind the scenes—confirming that API cost ownership often falls through the cracks unless surfaced explicitly.

**What it changed:** It reinforced keeping the manual form fast to fill with sensible defaults and adding clear "Estimated" badges on AI-inferred fields so engineers who do not know exact token counts or billing numbers can still get a usable baseline report. It also confirmed why Trimline targets engineering leads and CTOs who own the bill rather than individual contributors without billing access.
