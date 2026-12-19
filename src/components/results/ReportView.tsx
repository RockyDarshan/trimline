import Link from 'next/link';
import { CACHE_HIT_RATE, COMMITTED_DISCOUNT, ROUTING_EASY_SHARE } from '@/data/assumptions';
import { pct } from '@/lib/format';
import { getModel } from '@/lib/pricing';
import type { StoredReport } from '@/types/report';
import { HeadlineNumbers } from './HeadlineNumbers';
import { LeverChart } from './LeverChart';
import { LineBreakdown } from './LineBreakdown';
import { VerdictBanner } from './VerdictBanner';

/** Names of models in this report whose price is still being re-verified. */
function unverifiedModels({ report, lines }: StoredReport): string[] {
  const names = new Set<string>();
  lines.forEach((line, i) => {
    const r = report.lines[i];
    for (const id of [line.modelId, r?.recommendedModelId, r?.routedModelId]) {
      if (id && getModel(id).priceStatus === 'needs_recheck') names.add(getModel(id).name);
    }
  });
  return [...names];
}

export function ReportView({ stored }: { stored: StoredReport }) {
  const { report, lines } = stored;
  const unverified = unverifiedModels(stored);
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">Your LLM cost report</h1>
        <p className="mt-1 text-sm text-slate-700">Prices as of {report.pricingVersion}. An estimate from list prices, not a quote.</p>
      </header>

      <VerdictBanner report={report} />
      <HeadlineNumbers totals={report.totals} />

      {unverified.length > 0 ? (
        <p role="note" className="rounded-xl border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950">
          Heads up: the price for {unverified.join(', ')} is still being re-verified against the provider&apos;s official page, so treat figures involving it as approximate.
        </p>
      ) : null}

      <LeverChart totals={report.totals} />

      <section aria-labelledby="lines-heading" className="space-y-4">
        <h2 id="lines-heading" className="text-lg font-bold text-slate-900">Per workload</h2>
        {lines.map((line, i) => {
          const result = report.lines[i];
          return result ? <LineBreakdown key={line.id} line={line} result={result} /> : null;
        })}
      </section>

      <section aria-labelledby="assumptions-heading" className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm sm:p-6">
        <h2 id="assumptions-heading" className="text-lg font-bold text-slate-900">What this estimate assumes</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-800">
          <li>List prices from each provider&apos;s official pricing page. No negotiated or enterprise rates.</li>
          <li>Caching assumes {pct(CACHE_HIT_RATE)} of requests hit the cache for the repeated prefix.</li>
          <li>Routing sends {pct(ROUTING_EASY_SHARE.good_enough)} of easy requests to a smaller model for &quot;good enough&quot; and {pct(ROUTING_EASY_SHARE.cheapest_that_works)} for &quot;cheapest that works&quot;. Traffic that must stay frontier is never routed down. These splits are assumptions: measure them on your own traffic.</li>
          <li>Meterline committed capacity is a flat {pct(COMMITTED_DISCOUNT)} off list price. It is an assumption, not a quote, and is shown separately from the savings that need no commitment.</li>
          <li>Cheaper models are rated on a general benchmark, not on your task. Test any switch on your own examples before you move real traffic.</li>
          <li>Quality tiers come from a public benchmark (Artificial Analysis Intelligence Index). A model with no published score is never recommended.</li>
        </ul>
      </section>

      <p className="text-center text-sm text-slate-700">
        <Link href="/" className="font-semibold text-emerald-800 underline underline-offset-2">Run your own estimate</Link>
      </p>
    </div>
  );
}
