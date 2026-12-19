'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PRIMARY_CTA } from '@/data/copy';
import {
  EXAMPLE_LINES, clearDraft, clearInferred, countInferred, emptyFormLine, fromDraft, loadDraft,
  mergeIntake, newLineId, saveDraft, validateForm, type FormLine, type LineErrors,
} from '@/lib/form-state';
import { MAX_LINES } from '@/lib/schemas';
import type { DraftLine } from '@/lib/intake';
import { IntakeBox } from './IntakeBox';
import { LineEditor } from './LineEditor';

export function Calculator() {
  const router = useRouter();
  // Deterministic first render (matches the server); saved state is loaded after mount.
  const [lines, setLines] = useState<FormLine[]>(() => [emptyFormLine()]);
  const [loaded, setLoaded] = useState(false);
  const [errors, setErrors] = useState<Record<string, LineErrors>>({});
  const [reviewed, setReviewed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setLines(loadDraft(window.localStorage));
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) saveDraft(window.localStorage, lines);
  }, [lines, loaded]);

  const inferredCount = countInferred(lines);

  function update(id: string, patch: Partial<FormLine>, field?: Parameters<typeof clearInferred>[1]) {
    setLines((prev) => prev.map((l) => (l.id !== id ? l : field ? clearInferred({ ...l, ...patch }, field) : { ...l, ...patch })));
    setErrors((prev) => (prev[id] ? { ...prev, [id]: {} } : prev));
  }

  function onIntake(drafts: DraftLine[]) {
    const incoming = drafts.map((d) => fromDraft(d, newLineId()));
    setLines((prev) => mergeIntake(prev, incoming));
    setReviewed(false);
    setErrors({});
  }

  async function calculate() {
    setMessage(null);
    const result = validateForm(lines);
    if (!result.ok) {
      setErrors(result.errors);
      setMessage('Please fix the highlighted fields.');
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    if (inferredCount > 0 && !reviewed) {
      setMessage('Please confirm you have checked the estimated values.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ lines: result.lines }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; id?: string; message?: string } | null;
      if (res.ok && data?.ok && data.id) {
        router.push(`/r/${data.id}`);
        return;
      }
      setMessage(data?.message ?? 'Something went wrong. Your form is still here, so please try again.');
    } catch {
      setMessage('We could not reach the server. Your form is still here, so please try again.');
    }
    setBusy(false);
  }

  return (
    <div className="space-y-6">
      <IntakeBox onResult={onIntake} />

      <form noValidate onSubmit={(e) => { e.preventDefault(); void calculate(); }} className="space-y-6" aria-label="Workload form">
        {lines.map((line, i) => (
          <LineEditor
            key={line.id} line={line} index={i} errors={errors[line.id] ?? {}} canRemove={lines.length > 1}
            onChange={(patch, field) => update(line.id, patch, field)}
            onRemove={() => setLines((prev) => prev.filter((l) => l.id !== line.id))}
          />
        ))}

        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={lines.length >= MAX_LINES} onClick={() => setLines((p) => [...p, emptyFormLine(newLineId())])} className="min-h-11 rounded-lg border border-slate-400 bg-white px-4 text-base font-semibold text-slate-900 hover:bg-slate-50 disabled:text-slate-500">
            + Add another workload
          </button>
          <button type="button" onClick={() => { setLines(EXAMPLE_LINES.map((l) => ({ ...l, id: newLineId() }))); setErrors({}); }} className="min-h-11 rounded-lg px-4 text-base font-semibold text-slate-800 underline underline-offset-2 hover:bg-slate-100">
            Load an example
          </button>
          <button type="button" onClick={() => { clearDraft(window.localStorage); setLines([emptyFormLine(newLineId())]); setErrors({}); setReviewed(false); }} className="min-h-11 rounded-lg px-4 text-base font-semibold text-slate-800 underline underline-offset-2 hover:bg-slate-100">
            Clear form
          </button>
        </div>

        {inferredCount > 0 ? (
          <div className="rounded-xl border border-amber-400 bg-amber-50 p-4">
            <p className="text-sm font-semibold text-amber-950">{inferredCount} value{inferredCount === 1 ? '' : 's'} {inferredCount === 1 ? 'was' : 'were'} estimated by the AI.</p>
            <label className="mt-2 flex items-start gap-3 text-sm text-amber-950">
              <input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} className="mt-0.5 h-5 w-5 accent-emerald-700" />
              <span>I have checked the values marked &quot;Estimated&quot; and corrected anything that is wrong.</span>
            </label>
          </div>
        ) : null}

        <div>
          <button type="submit" disabled={busy} className="min-h-12 w-full rounded-xl bg-emerald-700 px-6 text-lg font-bold text-white hover:bg-emerald-800 disabled:bg-slate-500 sm:w-auto">
            {busy ? 'Calculating…' : PRIMARY_CTA}
          </button>
          <p className="mt-2 text-sm text-slate-600">No login. We ask for your email only after you have seen your results.</p>
          <div aria-live="polite">{message ? <p role="alert" className="mt-3 text-sm font-semibold text-red-800">{message}</p> : null}</div>
        </div>
      </form>
    </div>
  );
}
