'use client';

import { useState, type FormEvent } from 'react';
import { postLead } from '@/lib/lead-client';
import { Honeypot } from './Honeypot';

export function AlertsSignup({ reportId }: { reportId: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setResult(await postLead({ email: String(f.get('email') ?? ''), website: String(f.get('website') ?? ''), reportId, intent: 'price_alert' }));
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="relative mt-4 flex flex-wrap items-end gap-3" aria-label="Price-drop alerts">
      <div className="min-w-[14rem] flex-1">
        <label htmlFor="alert-email" className="block text-sm font-semibold text-slate-900">Email address</label>
        <input id="alert-email" name="email" type="email" required autoComplete="email" className="mt-1 block w-full rounded-lg border border-slate-400 bg-white px-3 py-2.5 text-base text-slate-900 shadow-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600" />
      </div>
      <Honeypot />
      <button type="submit" disabled={busy} className="min-h-11 rounded-lg bg-slate-800 px-5 text-base font-semibold text-white hover:bg-slate-900 disabled:bg-slate-500">
        {busy ? 'Saving…' : 'Tell me when prices drop'}
      </button>
      <div aria-live="polite" className="w-full">
        {result ? <p role={result.ok ? 'status' : 'alert'} className={`text-sm font-semibold ${result.ok ? 'text-emerald-900' : 'text-red-800'}`}>{result.message}</p> : null}
      </div>
    </form>
  );
}
