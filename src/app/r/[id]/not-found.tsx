import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="space-y-3">
      <h1 className="text-3xl font-extrabold text-slate-900">We could not find that report</h1>
      <p className="text-slate-800">The link may be mistyped, or the report may no longer exist.</p>
      <Link href="/" className="inline-block min-h-11 rounded-lg bg-emerald-700 px-5 py-2.5 font-semibold text-white hover:bg-emerald-800">Run a new estimate</Link>
    </div>
  );
}
