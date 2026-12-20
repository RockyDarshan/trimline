import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { LeadForm } from '@/components/LeadForm';
import { ReportView } from '@/components/results/ReportView';
import { analyzeWorkload } from '@/lib/cost-engine';
import { postLead } from '@/lib/lead-client';
import type { WorkloadLine } from '@/types/workload';

const base: WorkloadLine = {
  id: 'l1', label: 'Support chatbot', modelId: 'gpt-6.3-astra', requestsPerMonth: 40_000, avgInputTokens: 3500, avgOutputTokens: 300,
  task: 'chat', quality: 'good_enough', repeatedPrefixShare: 0.6, batchableShare: 0, sources: {},
};
const moderate: WorkloadLine = { ...base, modelId: 'gpt-6.2-sol', quality: 'must_stay_frontier' };
const efficient: WorkloadLine = { ...base, modelId: 'claude-haiku-5-5', task: 'classification_extraction', quality: 'cheapest_that_works', requestsPerMonth: 100_000, avgInputTokens: 500, avgOutputTokens: 20, repeatedPrefixShare: 0 };

function page(line: WorkloadLine, reportUrl?: string) {
  const report = analyzeWorkload([line], { id: 'AbCdEfGh12', createdAt: '2026-12-19T00:00:00.000Z' });
  return { report, markup: renderToStaticMarkup(createElement(ReportView, { stored: { report, lines: [line] }, reportUrl })) };
}

describe('what each visitor is offered', () => {
  it('offers a Meterline call prominently only for big savings', () => {
    const big = page(base);
    expect(big.report.verdict).toBe('high_savings');
    expect(big.markup).toContain('Request a call with Meterline');
    expect(big.markup).toContain('name="wantsCall"');
    const mid = page(moderate);
    expect(mid.report.verdict).toBe('moderate');
    expect(mid.markup).not.toContain('Request a call with Meterline');
    expect(mid.markup).not.toContain('name="wantsCall"');
  });

  it('is honest with an already-efficient setup: no sales push, a price-drop signup instead', () => {
    const eff = page(efficient);
    expect(eff.report.verdict).toBe('already_efficient');
    expect(eff.markup).not.toContain('Request a call with Meterline');
    expect(eff.markup).not.toContain('Capture even more with Meterline');
    expect(eff.markup).toContain('Tell me when prices drop');
    expect(eff.markup).toMatch(/will not invent a saving/);
    expect(page(base).markup).not.toContain('Tell me when prices drop');
  });

  it('shows share buttons only when the report address is known', () => {
    expect(page(base, 'https://t.example/r/AbCdEfGh12').markup).toContain('Share on LinkedIn');
    expect(page(base).markup).not.toContain('Share on X');
  });

  it('always lets a visitor save the report', () => {
    for (const l of [base, moderate, efficient]) expect(page(l).markup).toContain('id="save-report"');
  });
});

describe('lead form', () => {
  const markup = renderToStaticMarkup(createElement(LeadForm, { reportId: 'AbCdEfGh12', offerCall: false }));

  it('labels every field and keeps the optional ones optional', () => {
    for (const id of ['lead-email', 'lead-company', 'lead-role', 'lead-spend']) expect(markup).toContain(`for="${id}"`);
    expect(markup).toMatch(/id="lead-email"[^>]*required/);
    expect(markup).not.toMatch(/id="lead-company"[^>]*required/);
    expect(markup).toContain('Under $1,000 a month');
  });

  it('hides the bot trap from people and from screen readers', () => {
    expect(markup).toMatch(/aria-hidden="true"/);
    const trap = markup.match(/<input\b[^>]*name="website"[^>]*>/)?.[0] ?? '';
    expect(trap).toContain('tabindex="-1"');
    expect(trap).toContain('autoComplete="off"');
  });
});

describe('lead client', () => {
  it('leaves out optional fields that were left blank', async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ ok: true, message: 'Saved.' }), { status: 200 }));
    await postLead({ email: ' a@b.com ', reportId: 'AbCdEfGh12', intent: 'save_report', company: '  ', role: '', spendBand: '', website: '' }, f as never);
    const body = JSON.parse(String((f.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(body).toEqual({ email: 'a@b.com', reportId: 'AbCdEfGh12', intent: 'save_report', website: '' });
  });

  it('turns server errors and network failures into plain messages', async () => {
    expect(await postLead({ email: 'x', reportId: 'AbCdEfGh12', intent: 'save_report' }, (async () => new Response(JSON.stringify({ ok: false, message: 'Please enter a valid email address.' }), { status: 400 })) as never))
      .toEqual({ ok: false, message: 'Please enter a valid email address.' });
    expect((await postLead({ email: 'x', reportId: 'AbCdEfGh12', intent: 'save_report' }, (async () => { throw new Error('offline'); }) as never)).ok).toBe(false);
  });
});
