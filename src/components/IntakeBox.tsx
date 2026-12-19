'use client';

import { useState } from 'react';
import { EXAMPLE_TEXT, INTAKE_PRIVACY_NOTICE } from '@/data/copy';
import type { DraftLine } from '@/lib/intake';

const MAX = 1000;

type State = { kind: 'idle' } | { kind: 'busy' } | { kind: 'ok'; message: string } | { kind: 'error'; message: string };

export function IntakeBox({ onResult }: { onResult: (lines: DraftLine[]) => void }) {
  const [text, setText] = useState('');
  const [state, setState] = useState<State>({ kind: 'idle' });
  const tooShort = text.trim().length < 10;

  async function run() {
    setState({ kind: 'busy' });
    try {
      const res = await fetch('/api/intake', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; lines?: DraftLine[]; message?: string } | null;
      if (res.ok && data?.ok && data.lines) {
        onResult(data.lines);
        setState({ kind: 'ok', message: `Added ${data.lines.length} workload${data.lines.length === 1 ? '' : 's'} below. Values marked "Estimated" are guesses: please check them before calculating.` });
      } else {
        setState({ kind: 'error', message: data?.message ?? 'AI intake is unavailable right now. You can fill in the form below instead.' });
      }
    } catch {
      setState({ kind: 'error', message: 'AI intake is unavailable right now. You can fill in the form below instead.' });
    }
  }

  return (
    <section aria-labelledby="intake-heading" className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm sm:p-6">
      <h2 id="intake-heading" className="text-lg font-bold text-slate-900">Describe your workload in your own words</h2>
      <p className="mt-1 text-sm text-slate-700">Optional. We turn it into the form below, and you review everything before any cost is calculated.</p>
      <label htmlFor="intake-text" className="mt-4 block text-sm font-semibold text-slate-900">Your description</label>
      <textarea
        id="intake-text" rows={4} maxLength={MAX} value={text} onChange={(e) => setText(e.target.value)}
        aria-describedby="intake-notice intake-count"
        placeholder="Example: a support bot on GPT-4-class models, 40k chats a month, long system prompt…"
        className="mt-1 block w-full rounded-lg border border-slate-400 bg-white px-3 py-2.5 text-base text-slate-900 shadow-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600"
      />
      <p id="intake-count" className="mt-1 text-right text-sm text-slate-600">{text.length} / {MAX}</p>
      <p id="intake-notice" className="mt-2 rounded-lg bg-slate-100 p-3 text-sm text-slate-800">{INTAKE_PRIVACY_NOTICE}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={run} disabled={tooShort || state.kind === 'busy'} className="min-h-11 rounded-lg bg-emerald-700 px-5 text-base font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-500">
          {state.kind === 'busy' ? 'Reading your description…' : 'Fill in the form for me'}
        </button>
        <button type="button" onClick={() => setText(EXAMPLE_TEXT)} className="min-h-11 rounded-lg border border-slate-400 px-4 text-base font-semibold text-slate-900 hover:bg-slate-50">
          Try an example
        </button>
      </div>
      <div aria-live="polite" className="mt-3">
        {state.kind === 'ok' ? <p className="text-sm font-medium text-emerald-900">{state.message}</p> : null}
        {state.kind === 'error' ? <p role="alert" className="text-sm font-medium text-red-800">{state.message}</p> : null}
      </div>
    </section>
  );
}
