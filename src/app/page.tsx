import { Calculator } from '@/components/Calculator';
import { HERO_HEADLINE, HERO_SUB } from '@/data/copy';

export default function Home() {
  return (
    <div className="space-y-10">
      <section aria-labelledby="hero-heading">
        <h1 id="hero-heading" className="text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">{HERO_HEADLINE}</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-800">{HERO_SUB}</p>
      </section>
      <Calculator />
      <section aria-labelledby="how-heading" className="rounded-2xl border border-slate-300 bg-white p-5 sm:p-6">
        <h2 id="how-heading" className="text-lg font-bold text-slate-900">How the numbers are made</h2>
        <p className="mt-2 text-slate-800">
          Every cost is plain arithmetic on published list prices. We check five levers in a fixed order, each on top of the last, so nothing is counted twice: a cheaper model that meets your quality bar, routing easy requests to a smaller model, prompt caching, batch pricing, and finally Meterline&apos;s committed discount. An AI is used only to read your free-text description. It never touches the maths.
        </p>
      </section>
    </div>
  );
}
