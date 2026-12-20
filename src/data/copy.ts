/** Visitor-facing copy that several components and tests share. Client-safe (no server imports). */

export const HERO_HEADLINE = 'Find out how much of your LLM bill is waste';
export const HERO_SUB =
  'Describe your workload and get an instant, sourced estimate of savings from cheaper models, caching and batch pricing. Free, no login.';
export const PRIMARY_CTA = 'Calculate my savings';

/** Shown next to the AI intake box. Honest about where the text goes. */
export const INTAKE_PRIVACY_NOTICE =
  "AI intake sends your description to Google's Gemini API (free tier). Google may use it to improve its products and human reviewers may read it, so don't include confidential or personal information. The manual form sends nothing to an AI.";

export const EXAMPLE_TEXT =
  'We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.';

export const SPEND_BAND_LABELS: Record<string, string> = {
  under_1k: 'Under $1,000 a month',
  '1k_5k': '$1,000 to $5,000 a month',
  '5k_20k': '$5,000 to $20,000 a month',
  '20k_100k': '$20,000 to $100,000 a month',
  over_100k: 'Over $100,000 a month',
};
