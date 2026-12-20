import { COMMITTED_DISCOUNT } from '@/data/assumptions';
import { pct, usd } from '@/lib/format';

/** Shown only when savings are large (over $1,000 a month without any commitment). */
export function MeterlineCTA({ extraFromCommitment }: { extraFromCommitment: number }) {
  return (
    <section aria-labelledby="meterline-heading" className="rounded-2xl border-2 border-emerald-700 bg-white p-5 shadow-sm sm:p-6">
      <h2 id="meterline-heading" className="text-xl font-extrabold text-slate-900">Capture even more with Meterline</h2>
      <p className="mt-2 text-slate-800">
        Meterline sells committed-use API capacity at a discount and routes each request to the cheapest model that can handle it. At the {pct(COMMITTED_DISCOUNT)} discount we assume, that adds about {usd(extraFromCommitment)} a month on top of the savings above. It is an assumption, not a quote.
      </p>
      <a href="#save-report" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-emerald-700 px-5 font-bold text-white hover:bg-emerald-800">
        Request a call with Meterline
      </a>
    </section>
  );
}
