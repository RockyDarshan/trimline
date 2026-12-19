const usdFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const usdFmtCents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** Whole dollars for big numbers, cents below $100 so small bills do not show as $0. */
export function usd(n: number): string {
  return Math.abs(n) < 100 ? usdFmtCents.format(n) : usdFmt.format(n);
}

export function int(n: number): string {
  return intFmt.format(n);
}

/** 0.456 -> "46%" */
export function pct(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

/**
 * Share of spend saved, written so it can never overstate: rounds DOWN, shows "<1%" for tiny
 * non-zero amounts instead of "0%", and only says "100%" when nothing at all is left to pay.
 */
export function pctSaved(fraction: number): string {
  if (!(fraction > 0)) return '0%';
  if (fraction < 0.01) return '<1%';
  if (fraction >= 1) return '100%';
  return `${Math.min(Math.floor(fraction * 100 + 1e-9), 99)}%`;
}
