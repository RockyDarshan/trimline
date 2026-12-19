import { pctSaved, usd } from '@/lib/format';
import type { Report } from '@/types/report';

export function HeadlineNumbers({ totals }: { totals: Report['totals'] }) {
  const share = totals.currentMonthly > 0 ? totals.monthlySavings / totals.currentMonthly : 0;
  return (
    <dl className="grid gap-4 sm:grid-cols-3">
      <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
        <dt className="text-sm font-semibold text-slate-700">Current monthly spend</dt>
        <dd className="mt-1 text-3xl font-extrabold text-slate-900 sm:text-4xl">{usd(totals.currentMonthly)}</dd>
      </div>
      <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
        <dt className="text-sm font-semibold text-slate-700">Optimised monthly spend</dt>
        <dd className="mt-1 text-3xl font-extrabold text-slate-900 sm:text-4xl">{usd(totals.optimizedMonthly)}</dd>
      </div>
      <div className="rounded-2xl border-2 border-emerald-700 bg-emerald-50 p-5 shadow-sm">
        <dt className="text-sm font-semibold text-emerald-900">Annual savings</dt>
        <dd className="mt-1 text-3xl font-extrabold text-emerald-900 sm:text-4xl">{usd(totals.annualSavings)}</dd>
        <dd className="mt-1 text-sm text-emerald-900">{usd(totals.monthlySavings)} a month, {pctSaved(share)} of today&apos;s spend</dd>
      </div>
    </dl>
  );
}
