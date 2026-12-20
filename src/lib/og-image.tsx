import { ImageResponse } from 'next/og';
import { usd } from './format';
import type { StoredReport } from '@/types/report';

export const OG_SIZE = { width: 1200, height: 630 };

/** The picture people see when a report link is shared. Numbers only: no email, company or labels. */
export function ogContent(stored: StoredReport | null) {
  if (!stored) {
    return { kicker: 'Trimline', big: 'Find out how much of your LLM bill is waste', sub: 'A free check from Meterline. No login.' };
  }
  const { totals, verdict } = stored.report;
  const n = stored.lines.length;
  const efficient = verdict === 'already_efficient' || verdict === 'low_savings';
  return {
    kicker: 'LLM cost report',
    big: efficient ? 'Already efficient' : `Save ${usd(totals.annualSavings)} a year`,
    sub: efficient
      ? `Trimline found no meaningful savings on ${usd(totals.currentMonthly)} a month`
      : `${usd(totals.currentMonthly)} a month down to ${usd(totals.optimizedMonthly)} across ${n} workload${n === 1 ? '' : 's'}`,
  };
}

export function renderOgImage(stored: StoredReport | null) {
  const c = ogContent(stored);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#064e3b', color: '#ffffff', padding: 72 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 34 }}>
          <div style={{ display: 'flex', fontWeight: 800 }}>Trimline</div>
          <div style={{ display: 'flex', color: '#6ee7b7' }}>{c.kicker}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 96, fontWeight: 800, lineHeight: 1.05 }}>{c.big}</div>
          <div style={{ display: 'flex', fontSize: 36, color: '#a7f3d0', marginTop: 28 }}>{c.sub}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#6ee7b7' }}>Check your own LLM bill: free, no login</div>
      </div>
    ),
    { ...OG_SIZE },
  );
}
