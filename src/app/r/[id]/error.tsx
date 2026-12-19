'use client';

export default function ReportError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="space-y-3">
      <h1 className="text-3xl font-extrabold text-slate-900">This report could not be loaded</h1>
      <p className="text-slate-800">Something went wrong on our side. Please try again in a moment.</p>
      <button type="button" onClick={reset} className="min-h-11 rounded-lg bg-emerald-700 px-5 font-semibold text-white hover:bg-emerald-800">Try again</button>
    </div>
  );
}
