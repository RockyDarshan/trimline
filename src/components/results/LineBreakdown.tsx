import { pct, pctSaved, usd } from '@/lib/format';
import { getModel } from '@/lib/pricing';
import type { LineResult } from '@/types/report';
import type { WorkloadLine } from '@/types/workload';
import { ModelComparison } from './ModelComparison';

export function LineBreakdown({ line, result }: { line: WorkloadLine; result: LineResult }) {
  const savings = result.baselineMonthly - result.optimizedMonthly;
  const share = result.baselineMonthly > 0 ? savings / result.baselineMonthly : 0;
  const current = getModel(line.modelId);
  const recommended = getModel(result.recommendedModelId);
  const routed = result.routedModelId ? getModel(result.routedModelId) : null;
  const switched = result.recommendedModelId !== line.modelId;

  return (
    <article aria-labelledby={`line-${line.id}`} className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm sm:p-6">
      <h3 id={`line-${line.id}`} className="text-lg font-bold text-slate-900">{line.label}</h3>
      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        <div>
          <p className="text-sm font-semibold text-slate-700">Today</p>
          <p className="text-base font-semibold text-slate-900">{current.name}</p>
          <p className="text-slate-800">{usd(result.baselineMonthly)} a month</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-700">Recommended</p>
          <p className="text-base font-semibold text-slate-900">
            {switched ? recommended.name : `Stay on ${current.name}`}
            {routed ? ` + ${routed.name} for ${pct(result.routedShare)} of requests` : ''}
          </p>
          <p className="text-slate-800">{usd(result.optimizedMonthly)} a month</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-700">You save</p>
          <p className="text-base font-bold text-emerald-900">{savings > 0.005 ? `${usd(savings)} a month (${pctSaved(share)})` : 'No saving found'}</p>
        </div>
      </div>
      <p className="mt-3 text-base text-slate-900">{result.reason}</p>

      <details className="mt-3 rounded-lg bg-slate-50 p-3">
        <summary className="cursor-pointer text-sm font-semibold text-slate-900">How each step contributes</summary>
        <ol className="mt-2 space-y-2 text-sm text-slate-800">
          {result.steps.map((s) => (
            <li key={s.lever}>
              <span className="font-semibold">{s.applied ? `${usd(s.savings)} saved` : 'Not applied'}.</span> {s.note}
            </li>
          ))}
        </ol>
      </details>

      <ModelComparison line={line} result={result} />
    </article>
  );
}
