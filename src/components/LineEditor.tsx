import type { ReactNode } from 'react';
import { MODELS } from '@/data/models';
import { QUALITY_LABELS, TASK_LABELS } from '@/data/labels';
import { PROVIDERS, type Provider } from '@/types/models';
import { QUALITY_REQS, TASK_TYPES, type TrackedField } from '@/types/workload';
import type { FormLine, LineErrors, LineField } from '@/lib/form-state';

const PROVIDER_NAMES: Record<Provider, string> = {
  openai: 'OpenAI', anthropic: 'Anthropic', google: 'Google', mistral: 'Mistral', deepseek: 'DeepSeek', groq: 'Open-weight models (Groq)',
};

const control =
  'mt-1 block w-full rounded-lg border border-slate-400 bg-white px-3 py-2.5 text-base text-slate-900 shadow-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 aria-[invalid=true]:border-red-700';

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  inferred?: boolean;
  children: ReactNode;
}

/** aria props shared by every control so labels, hints and errors are always wired up the same way. */
function a11y(id: string, hint?: string, error?: string) {
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-err` : ''].filter(Boolean).join(' ') || undefined;
  return { id, 'aria-describedby': describedBy, 'aria-invalid': Boolean(error) } as const;
}

function Field({ id, label, hint, error, inferred, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-slate-900">
        {label}
        {inferred ? (
          <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">Estimated, please check</span>
        ) : null}
      </label>
      {children}
      {hint ? <p id={`${id}-hint`} className="mt-1 text-sm text-slate-600">{hint}</p> : null}
      {error ? <p id={`${id}-err`} className="mt-1 text-sm font-medium text-red-800">{error}</p> : null}
    </div>
  );
}

export interface LineEditorProps {
  line: FormLine;
  index: number;
  errors: LineErrors;
  canRemove: boolean;
  onChange: (patch: Partial<FormLine>, field?: LineField) => void;
  onRemove: () => void;
}

export function LineEditor({ line, index, errors, canRemove, onChange, onRemove }: LineEditorProps) {
  const id = (name: string) => `${line.id}-${name}`;
  const inferred = (f: TrackedField) => line.sources[f] === 'inferred';
  const textInput = (name: string, field: LineField, value: string, hint?: string, mode: 'text' | 'numeric' | 'decimal' = 'text') => (
    <input
      {...a11y(id(name), hint, errors[field])} type="text" inputMode={mode} className={control} value={value}
      onChange={(e) => onChange({ [field]: e.target.value } as Partial<FormLine>, field)}
    />
  );

  return (
    <fieldset className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm sm:p-6">
      <legend className="px-2 text-base font-bold text-slate-900">Workload {index + 1}</legend>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={id('label')} label="Name" hint="Appears on your shareable report." error={errors.label}>
          {textInput('label', 'label', line.label, 'Appears on your shareable report.')}
        </Field>

        <Field id={id('modelId')} label="Model you use today" error={errors.modelId} inferred={inferred('modelId')}>
          <select {...a11y(id('modelId'), undefined, errors.modelId)} className={control} value={line.modelId} onChange={(e) => onChange({ modelId: e.target.value as FormLine['modelId'] }, 'modelId')}>
            <option value="">Choose a model…</option>
            {PROVIDERS.map((p) => (
              <optgroup key={p} label={PROVIDER_NAMES[p]}>
                {MODELS.filter((m) => m.provider === p).map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>

        <Field id={id('requests')} label="Requests per month" hint="For example 40000 or 40k." error={errors.requestsPerMonth} inferred={inferred('requestsPerMonth')}>
          {textInput('requests', 'requestsPerMonth', line.requestsPerMonth, 'For example 40000 or 40k.', 'numeric')}
        </Field>

        <Field id={id('task')} label="Task type">
          <select {...a11y(id('task'))} className={control} value={line.task} onChange={(e) => onChange({ task: e.target.value as FormLine['task'] })}>
            {TASK_TYPES.map((t) => <option key={t} value={t}>{TASK_LABELS[t]}</option>)}
          </select>
        </Field>

        <Field id={id('input')} label="Average input tokens per request" hint="Prompt plus any context. About 750 words is roughly 1,000 tokens." error={errors.avgInputTokens} inferred={inferred('avgInputTokens')}>
          {textInput('input', 'avgInputTokens', line.avgInputTokens, 'Prompt plus any context. About 750 words is roughly 1,000 tokens.', 'numeric')}
        </Field>

        <Field id={id('output')} label="Average output tokens per request" error={errors.avgOutputTokens} inferred={inferred('avgOutputTokens')}>
          {textInput('output', 'avgOutputTokens', line.avgOutputTokens, undefined, 'numeric')}
        </Field>

        <Field id={id('quality')} label="Quality requirement" hint="Must stay frontier: quality cannot drop. Cheapest that works: cost is the priority." inferred={inferred('quality')}>
          <select {...a11y(id('quality'), 'Must stay frontier: quality cannot drop. Cheapest that works: cost is the priority.')} className={control} value={line.quality} onChange={(e) => onChange({ quality: e.target.value as FormLine['quality'] })}>
            {QUALITY_REQS.map((q) => <option key={q} value={q}>{QUALITY_LABELS[q]}</option>)}
          </select>
        </Field>

        <Field id={id('prefix')} label="Repeated prefix (% of input)" hint="System prompt or shared context sent with every request. Used for caching." error={errors.repeatedPrefixPct} inferred={inferred('repeatedPrefixShare')}>
          {textInput('prefix', 'repeatedPrefixPct', line.repeatedPrefixPct, 'System prompt or shared context sent with every request. Used for caching.', 'decimal')}
        </Field>

        <Field id={id('batch')} label="Can wait up to 24 hours (% of requests)" hint="Nightly or offline jobs. Used for batch pricing." error={errors.batchablePct} inferred={inferred('batchableShare')}>
          {textInput('batch', 'batchablePct', line.batchablePct, 'Nightly or offline jobs. Used for batch pricing.', 'decimal')}
        </Field>
      </div>

      <details className="mt-5 rounded-lg bg-slate-50 p-4">
        <summary className="cursor-pointer text-sm font-semibold text-slate-900">Retries and chat history (often missed)</summary>
        <p className="mt-2 text-sm text-slate-700">
          Real bills often run well above a spreadsheet estimate because failed calls are retried and chat history is re-sent on every turn. Leave these at 0 if you are not sure.
        </p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <Field id={id('retry')} label="Retried requests (% extra calls)" hint="20 means one in five requests is sent again." error={errors.retryPct}>
            {textInput('retry', 'retryPct', line.retryPct, '20 means one in five requests is sent again.', 'decimal')}
          </Field>
          <Field id={id('history')} label="Re-sent history (tokens per request)" hint="Earlier conversation sent along with each new message." error={errors.historyTokens}>
            {textInput('history', 'historyTokens', line.historyTokens, 'Earlier conversation sent along with each new message.', 'numeric')}
          </Field>
        </div>
      </details>

      {canRemove ? (
        <button type="button" onClick={onRemove} aria-label={`Remove workload ${index + 1}`} className="mt-4 min-h-11 rounded-lg px-3 text-sm font-semibold text-red-800 underline underline-offset-2 hover:bg-red-50">
          Remove this workload
        </button>
      ) : null}
    </fieldset>
  );
}
