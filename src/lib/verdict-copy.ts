import { COMMITTED_DISCOUNT } from '@/data/assumptions';
import type { Report, Verdict } from '@/types/report';
import { pct, usd } from './format';

/** Honest, template-built messaging per verdict. Never invents savings for an efficient setup. */
export interface VerdictCopy {
  title: string;
  body: string;
  tone: 'positive' | 'neutral';
}

export function verdictCopy(verdict: Verdict, totals: Report['totals']): VerdictCopy {
  const noCommit = totals.monthlySavings - totals.byLever.committed;
  const withCommit = totals.monthlySavings;
  const committedPct = pct(COMMITTED_DISCOUNT);
  switch (verdict) {
    case 'high_savings':
      return {
        tone: 'positive',
        title: 'Big savings are available',
        body: `About ${usd(noCommit)} a month comes from changes that need no commitment. Meterline's committed capacity (we assume ${committedPct} off list price) could take the total to ${usd(withCommit)} a month.`,
      };
    case 'moderate':
      return {
        tone: 'positive',
        title: 'Worthwhile savings',
        body: `About ${usd(noCommit)} a month comes from changes that need no commitment. Meterline's committed capacity (we assume ${committedPct} off list price) would add a further ${usd(totals.byLever.committed)}.`,
      };
    case 'low_savings':
      return {
        tone: 'neutral',
        title: 'The savings here are small',
        body: `Less than $50 a month is available without a commitment. That is rarely worth a migration, so we have not stretched the numbers. Prices change often, so it is worth checking again later.`,
      };
    case 'already_efficient':
      return {
        tone: 'neutral',
        title: 'Your setup is already efficient',
        body: `We found under 5% savings beyond Meterline's flat ${committedPct} committed discount. We would rather say so than invent savings. Prices change often, so it is worth checking again later.`,
      };
  }
}
