import { describe, expect, it } from 'vitest';
import { analyzeWorkload } from '@/lib/cost-engine';
import { createReport, type ReportDeps } from '@/lib/report-service';
import { isValidReportId, newReportId } from '@/lib/report-store';
import type { StoredReport } from '@/types/report';
import type { WorkloadLine } from '@/types/workload';

const line: WorkloadLine = {
  id: 'l1', label: 'Support bot', modelId: 'gpt-6.3-astra', requestsPerMonth: 40_000, avgInputTokens: 3500, avgOutputTokens: 300,
  task: 'chat', quality: 'good_enough', repeatedPrefixShare: 0.6, batchableShare: 0, sources: {},
};
const FIXED = new Date('2026-12-18T10:00:00.000Z');

function deps(over: Partial<ReportDeps> = {}) {
  const saved: StoredReport[] = [];
  const d: ReportDeps = {
    checkRate: async () => ({ allowed: true, retryAfterSec: 0 }),
    save: async (s) => { saved.push(s); },
    newId: () => 'AbCdEfGh12',
    now: () => FIXED,
    ...over,
  };
  return { d, saved };
}

describe('creating a report', () => {
  it('runs the deterministic engine, saves the result with the input, and returns the id', async () => {
    const { d, saved } = deps();
    const r = await createReport(d, 'visitor', { lines: [line] });
    expect(r).toEqual({ ok: true, id: 'AbCdEfGh12' });
    expect(saved).toHaveLength(1);
    expect(saved[0]?.report).toEqual(analyzeWorkload([line], { id: 'AbCdEfGh12', createdAt: FIXED.toISOString() }));
    expect(saved[0]?.lines).toEqual([line]);
  });

  it('rejects invalid input with a clear message and does not save or rate-limit-count', async () => {
    const { d, saved } = deps();
    for (const body of [null, {}, { lines: [] }, { lines: [{ ...line, modelId: 'gpt-4' }] }, { lines: [{ ...line, batchableShare: 2 }] }, { lines: Array(11).fill(line) }]) {
      const r = await createReport(d, 'v', body);
      expect(r).toMatchObject({ ok: false, status: 400, reason: 'bad_request' });
    }
    expect(saved).toHaveLength(0);
  });

  it('stops visitors who create too many reports, without saving', async () => {
    const { d, saved } = deps({ checkRate: async () => ({ allowed: false, retryAfterSec: 90 }) });
    expect(await createReport(d, 'v', { lines: [line] })).toMatchObject({ ok: false, status: 429, reason: 'rate_limited', retryAfterSec: 90 });
    expect(saved).toHaveLength(0);
  });

  it('says so, and keeps the form, when the database is down', async () => {
    const { d } = deps({ save: async () => { throw new Error('db down'); } });
    const r = await createReport(d, 'v', { lines: [line] });
    expect(r).toMatchObject({ ok: false, status: 503, reason: 'unavailable' });
    if (!r.ok) expect(r.message).toMatch(/form is still here/i);
  });

  it('stores no email or company anywhere in the public report', async () => {
    const { d, saved } = deps();
    await createReport(d, 'v', { lines: [line], email: 'a@b.com', company: 'Acme' });
    const json = JSON.stringify(saved[0]);
    expect(json).not.toMatch(/a@b\.com|Acme|email|company/i);
  });

  it('makes unguessable, url-safe 10-character ids and rejects anything else', () => {
    const ids = new Set(Array.from({ length: 200 }, newReportId));
    expect(ids.size).toBe(200);
    for (const id of ids) expect(isValidReportId(id)).toBe(true);
    for (const bad of ['', 'short', 'has spaces!', "x'; drop table reports;--", 'a'.repeat(11)]) expect(isValidReportId(bad)).toBe(false);
  });
});
