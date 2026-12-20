'use client';

import { useRef, useState, type FormEvent } from 'react';
import { SPEND_BAND_LABELS } from '@/data/copy';
import { postLead } from '@/lib/lead-client';
import { SPEND_BANDS } from '@/lib/schemas';
import { Honeypot } from './Honeypot';

const control =
  'mt-1 block w-full rounded-lg border border-slate-400 bg-white px-3 py-2.5 text-base text-slate-900 shadow-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600';

export function LeadForm({ reportId, offerCall }: { reportId: string; offerCall: boolean }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const r = await postLead({
      email: String(f.get('email') ?? ''),
      company: String(f.get('company') ?? ''),
      role: String(f.get('role') ?? ''),
      spendBand: String(f.get('spendBand') ?? ''),
      wantsCall: f.get('wantsCall') === 'on',
      website: String(f.get('website') ?? ''),
      reportId,
      intent: 'save_report',
    });
    setResult(r);
    setBusy(false);
    if (r.ok) formRef.current?.reset();
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="relative space-y-4" aria-label="Save this report">
      <div>
        <label htmlFor="lead-email" className="block text-sm font-semibold text-slate-900">Email address</label>
        <input id="lead-email" name="email" type="email" required autoComplete="email" className={control} aria-describedby="lead-email-hint" />
        <p id="lead-email-hint" className="mt-1 text-sm text-slate-600">We email you a link to this report. No newsletter. Your email is never shown on the shareable page.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="lead-company" className="block text-sm font-semibold text-slate-900">Company <span className="font-normal text-slate-600">(optional)</span></label>
          <input id="lead-company" name="company" type="text" autoComplete="organization" className={control} />
        </div>
        <div>
          <label htmlFor="lead-role" className="block text-sm font-semibold text-slate-900">Your role <span className="font-normal text-slate-600">(optional)</span></label>
          <input id="lead-role" name="role" type="text" autoComplete="organization-title" className={control} />
        </div>
        <div>
          <label htmlFor="lead-spend" className="block text-sm font-semibold text-slate-900">Monthly LLM spend <span className="font-normal text-slate-600">(optional)</span></label>
          <select id="lead-spend" name="spendBand" defaultValue="" className={control}>
            <option value="">Prefer not to say</option>
            {SPEND_BANDS.map((b) => <option key={b} value={b}>{SPEND_BAND_LABELS[b]}</option>)}
          </select>
        </div>
      </div>
      {offerCall ? (
        <label className="flex items-start gap-3 rounded-xl border border-emerald-700 bg-emerald-50 p-4 text-sm text-emerald-950">
          <input type="checkbox" name="wantsCall" defaultChecked className="mt-0.5 h-5 w-5 accent-emerald-700" />
          <span>Yes, I would like a call with Meterline about committed capacity.</span>
        </label>
      ) : null}
      <Honeypot />
      <button type="submit" disabled={busy} className="min-h-12 rounded-xl bg-emerald-700 px-6 text-base font-bold text-white hover:bg-emerald-800 disabled:bg-slate-500">
        {busy ? 'Saving…' : 'Email me this report'}
      </button>
      <div aria-live="polite">
        {result ? <p role={result.ok ? 'status' : 'alert'} className={`text-sm font-semibold ${result.ok ? 'text-emerald-900' : 'text-red-800'}`}>{result.message}</p> : null}
      </div>
    </form>
  );
}
