/**
 * Countries where Trimline does not send visitor text to the FREE tier of the Gemini API.
 * Google's terms are understood to require paid services for end users in the EEA, Switzerland and
 * the UK. Verify this in the Gemini API Additional Terms before launch. Set GEMINI_PAID_TIER=true
 * once the key is on a paid plan and this guard switches off.
 */
const RESTRICTED = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT',
  'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', // EU
  'IS', 'LI', 'NO', // rest of the EEA
  'CH', 'GB',
]);

export function isRestrictedCountry(code: string | null | undefined): boolean {
  return Boolean(code) && RESTRICTED.has((code as string).toUpperCase());
}
