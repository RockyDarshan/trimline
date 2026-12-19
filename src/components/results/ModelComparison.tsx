import { QUALITY_LABELS, TASK_LABELS, TIER_LABELS } from '@/data/labels';
import { usd } from '@/lib/format';
import { getModel } from '@/lib/pricing';
import type { LineResult } from '@/types/report';
import type { WorkloadLine } from '@/types/workload';

export function ModelComparison({ line, result }: { line: WorkloadLine; result: LineResult }) {
  if (result.topOptions.length === 0) return null;
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
        <caption className="pb-2 text-left text-sm font-semibold text-slate-900">
          Top {result.topOptions.length} models that meet &quot;{QUALITY_LABELS[line.quality]}&quot; for {TASK_LABELS[line.task]}
        </caption>
        <thead>
          <tr className="border-b border-slate-300 text-slate-800">
            <th scope="col" className="py-2 pr-3 font-semibold">Model</th>
            <th scope="col" className="py-2 pr-3 font-semibold">Quality tier</th>
            <th scope="col" className="py-2 pr-3 font-semibold">Est. monthly cost</th>
            <th scope="col" className="py-2 font-semibold">Trade-off</th>
          </tr>
        </thead>
        <tbody>
          {result.topOptions.map((o) => (
            <tr key={o.modelId} className="border-b border-slate-200 align-top">
              <th scope="row" className="py-2 pr-3 font-semibold text-slate-900">{getModel(o.modelId).name}</th>
              <td className="py-2 pr-3 text-slate-800">{TIER_LABELS[o.tier]}</td>
              <td className="py-2 pr-3 text-slate-800">{usd(o.monthlyCost)}</td>
              <td className="py-2 text-slate-800">{o.tradeoff}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-sm text-slate-600">Estimated cost is list price with caching and batch applied, before routing and any committed discount.</p>
    </div>
  );
}
