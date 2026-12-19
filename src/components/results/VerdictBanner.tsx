import { verdictCopy } from '@/lib/verdict-copy';
import type { Report } from '@/types/report';

export function VerdictBanner({ report }: { report: Report }) {
  const copy = verdictCopy(report.verdict, report.totals);
  const positive = copy.tone === 'positive';
  return (
    <section
      aria-labelledby="verdict-heading"
      className={`rounded-2xl border p-5 ${positive ? 'border-emerald-700 bg-emerald-50' : 'border-slate-400 bg-slate-100'}`}
    >
      <h2 id="verdict-heading" className={`text-lg font-bold ${positive ? 'text-emerald-950' : 'text-slate-900'}`}>{copy.title}</h2>
      <p className={`mt-1 text-base ${positive ? 'text-emerald-950' : 'text-slate-800'}`}>{copy.body}</p>
    </section>
  );
}
