import { pctSaved, usd } from '@/lib/format';
import { LEVERS, type LeverName, type Report } from '@/types/report';

const LABELS: Record<LeverName, string> = {
  downgrade: 'Switch to a cheaper model',
  routing: 'Route easy requests to a smaller model',
  caching: 'Prompt caching',
  batch: 'Batch pricing',
  committed: 'Meterline committed capacity (assumed discount)',
};

/** Plain HTML bars: no chart library, works server-rendered, and every value is also written as text. */
export function LeverChart({ totals }: { totals: Report['totals'] }) {
  const max = Math.max(...LEVERS.map((l) => totals.byLever[l]), 0.01);
  return (
    <section aria-labelledby="levers-heading" className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm sm:p-6">
      <h2 id="levers-heading" className="text-lg font-bold text-slate-900">Where the savings come from</h2>
      <p className="mt-1 text-sm text-slate-700">
        Levers are applied in this order, each on top of the one before, so nothing is counted twice.
      </p>
      <ol className="mt-4 space-y-4">
        {LEVERS.map((lever) => {
          const value = totals.byLever[lever];
          const width = Math.max(0, Math.min(100, (value / max) * 100));
          const share = totals.currentMonthly > 0 ? value / totals.currentMonthly : 0;
          return (
            <li key={lever}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
                <span className="font-semibold text-slate-900">{LABELS[lever]}</span>
                <span className="text-slate-800">
                  {value > 0.005 ? `${usd(value)} a month (${pctSaved(share)} of spend)` : 'No saving found'}
                </span>
              </div>
              <div aria-hidden="true" className="mt-1 h-3 w-full rounded-full bg-slate-200">
                <div className={`h-3 rounded-full ${lever === 'committed' ? 'bg-slate-600' : 'bg-emerald-700'}`} style={{ width: `${width}%` }} />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
