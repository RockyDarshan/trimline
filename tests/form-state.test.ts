import { describe, expect, it } from 'vitest';
import {
  EXAMPLE_LINES, STORAGE_KEY, clearInferred, countInferred, deserializeDraft, emptyFormLine, fromDraft,
  isPristine, loadDraft, mergeIntake, parseCount, parsePercent, saveDraft, serializeDraft, validateForm, validateLine,
  type FormLine,
} from '@/lib/form-state';
import { MAX_LINES } from '@/lib/schemas';

const good = (o: Partial<FormLine> = {}): FormLine => ({ ...EXAMPLE_LINES[0]!, id: 'a', ...o });
const memory = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k), data };
};

describe('form validation', () => {
  it('reads friendly number formats: 40,000, 40k, 2.5m, and rejects junk', () => {
    expect(parseCount('40000')).toBe(40_000);
    expect(parseCount('40,000')).toBe(40_000);
    expect(parseCount('40k')).toBe(40_000);
    expect(parseCount('2.5M')).toBe(2_500_000);
    expect(parseCount('1.5')).toBeNull();
    expect(parseCount('abc')).toBeNull();
    expect(parseCount('')).toBeNull();
    expect(parsePercent('60%')).toBe(60);
    expect(parsePercent('')).toBeNull();
  });

  it('turns a valid form line into a workload line with fractions, numbers and the source marks', () => {
    const r = validateLine(good({ requestsPerMonth: '40k', repeatedPrefixPct: '60%', retryPct: '20', historyTokens: '1,500', sources: { avgInputTokens: 'inferred' } }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.line.requestsPerMonth).toBe(40_000);
      expect(r.line.repeatedPrefixShare).toBeCloseTo(0.6, 9);
      expect(r.line.retryRate).toBeCloseTo(0.2, 9);
      expect(r.line.historyTokens).toBe(1500);
      expect(r.line.sources.avgInputTokens).toBe('inferred');
    }
  });

  it('explains each problem in plain words, field by field', () => {
    const r = validateLine({ ...emptyFormLine('z'), requestsPerMonth: 'lots', avgInputTokens: '0', repeatedPrefixPct: '150', batchablePct: '-5' });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.label).toMatch(/name/i);
      expect(r.errors.modelId).toMatch(/choose/i);
      expect(r.errors.requestsPerMonth).toMatch(/whole number/i);
      expect(r.errors.avgInputTokens).toMatch(/1 or more/);
      expect(r.errors.repeatedPrefixPct).toMatch(/0 to 100/);
      expect(r.errors.batchablePct).toMatch(/0 to 100/);
    }
  });

  it('validates every line and reports errors only for the bad ones', () => {
    const ok = validateForm([good({ id: 'a' }), good({ id: 'b' })]);
    expect(ok.ok).toBe(true);
    const bad = validateForm([good({ id: 'a' }), good({ id: 'b', label: '' })]);
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(Object.keys(bad.errors)).toEqual(['b']);
  });
});

describe('AI intake review', () => {
  const draft = {
    id: 'line-1', label: 'Support bot', modelId: null, requestsPerMonth: 40000, avgInputTokens: 3500, avgOutputTokens: 300,
    task: 'chat' as const, quality: 'good_enough' as const, repeatedPrefixShare: 0.6, batchableShare: 0,
    sources: { modelId: 'inferred' as const, avgInputTokens: 'inferred' as const },
  };

  it('keeps inferred marks, turns shares into percentages, and leaves an unknown model blank', () => {
    const f = fromDraft(draft, 'x');
    expect(f.modelId).toBe('');
    expect(f.repeatedPrefixPct).toBe('60');
    expect(countInferred([f])).toBe(2);
  });

  it('stops counting a value as inferred once the person edits it', () => {
    const f = fromDraft(draft, 'x');
    const edited = clearInferred({ ...f, avgInputTokens: '4000' }, 'avgInputTokens');
    expect(edited.sources.avgInputTokens).toBeUndefined();
    expect(edited.sources.modelId).toBe('inferred');
    expect(clearInferred(f, 'label')).toBe(f);
  });

  it('replaces an untouched form with AI results but appends to a form already in use, up to the line limit', () => {
    const incoming = [fromDraft(draft, 'n1')];
    expect(isPristine([emptyFormLine()])).toBe(true);
    expect(mergeIntake([emptyFormLine()], incoming)).toEqual(incoming);
    const used = [good({ id: 'a' })];
    expect(mergeIntake(used, incoming)).toHaveLength(2);
    const many = Array.from({ length: MAX_LINES }, (_, i) => good({ id: `m${i}` }));
    expect(mergeIntake(many, incoming)).toHaveLength(MAX_LINES);
  });
});

describe('saved form state (survives a reload)', () => {
  it('round-trips through storage', () => {
    const store = memory();
    const lines = [good({ id: 'a' }), good({ id: 'b', label: 'Second' })];
    saveDraft(store, lines);
    expect(store.data.has(STORAGE_KEY)).toBe(true);
    expect(loadDraft(store)).toEqual(lines);
  });

  it('never trusts storage: corrupt, wrong-shape, wrong-version and oversized data fall back to a blank form', () => {
    const blank = [emptyFormLine()];
    expect(deserializeDraft(null)).toEqual(blank);
    expect(deserializeDraft('{not json')).toEqual(blank);
    expect(deserializeDraft(JSON.stringify({ v: 2, lines: [good()] }))).toEqual(blank);
    expect(deserializeDraft(JSON.stringify({ v: 1, lines: [{ ...good(), modelId: 'gpt-4' }] }))).toEqual(blank);
    expect(deserializeDraft(JSON.stringify({ v: 1, lines: [] }))).toEqual(blank);
    expect(deserializeDraft(serializeDraft(Array.from({ length: MAX_LINES + 1 }, (_, i) => good({ id: `m${i}` }))))).toEqual(blank);
  });

  it('keeps working when storage is blocked or full', () => {
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); }, removeItem: () => { throw new Error('blocked'); } };
    expect(() => saveDraft(broken, [good()])).not.toThrow();
    expect(loadDraft(broken)).toEqual([emptyFormLine()]);
    expect(loadDraft(undefined)).toEqual([emptyFormLine()]);
  });
});
