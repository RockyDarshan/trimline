/**
 * The model used for the plain-English intake (the only LLM call in Trimline).
 * It is NOT part of the recommendation catalog: users are never advised to use it.
 *
 * Why this one: in a probe on 2026-12-18 from my machine, gemini-4-hydrogen and gemini-3.8-flash
 * timed out after 15 to 60 seconds on the free tier, while this model answered in about 1.4 s.
 * The name is pinned on purpose: a "-latest" alias can change model without notice.
 *
 * The free tier bills $0. The spend cap still counts every call at the list price below, as a
 * safety margin and so the cap keeps protecting the key if it is ever moved to a paid plan.
 * PRICE STATUS: needs_recheck. The figures are carried over from an earlier Gemini 3.1 Flash-Lite
 * price listing and must be confirmed on the official page for this preview model.
 */
export const INTAKE_MODEL = {
  apiName: 'gemini-3.1-flash-lite-preview',
  inputPer1M: 0.25,
  outputPer1M: 1.5,
  priceStatus: 'needs_recheck',
  priceSource: 'https://ai.google.dev/gemini-api/docs/pricing',
  checkedOn: '2026-12-18',
} as const;
