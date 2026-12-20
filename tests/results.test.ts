import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { analyzeWorkload } from '@/lib/cost-engine';
import { verdictCopy } from '@/lib/verdict-copy';
import { HeadlineNumbers } from '@/components/results/HeadlineNumbers';
import { LeverChart } from '@/components/results/LeverChart';
import { ReportView } from '@/components/results/ReportView';
import type { Report } from '@/types/report';
import type { WorkloadLine } from '@/types/workload';

const base: WorkloadLine = {
  id: 'l1', label: 'Support chatbot', modelId: 'gpt-6.3-astra', requestsPerMonth: 40_000, avgInputTokens: 3500, avgOutputTokens: 300,
  task: 'chat', quality: 'good_enough', repeatedPrefixShare: 0.6, batchableShare: 0, sources: {},
};
const META = { id: 'AbCdEfGh12', createdAt: '2026-12-18T00:00:00.000Z' };
const html = (lines: WorkloadLine[]) => {
  const report = analyzeWorkload(lines, META);
  return { report, markup: renderToStaticMarkup(createElement(ReportView, { stored: { report, lines } })) };
};

describe('results page', () => {
  it('shows the three headline numbers, the lever chart, per-line detail and the top-3 table', () => {
    const { markup } = html([base]);
    expect(markup).toContain('Current monthly spend');
    expect(markup).toContain('Optimised monthly spend');
    expect(markup).toContain('Annual savings');
    expect(markup).toContain('Where the savings come from');
    expect(markup).toContain('Support chatbot');
    expect(markup).toContain('GPT-6.3 Astra');
    expect(markup).toMatch(/Top \d models that meet/);
    expect(markup).toContain('What this estimate assumes');
  });

  it('lists all five levers, with the Meterline discount labelled as an assumption', () => {
    const { report } = html([base]);
    const markup = renderToStaticMarkup(createElement(LeverChart, { totals: report.totals }));
    for (const label of ['Switch to a cheaper model', 'Route easy requests', 'Prompt caching', 'Batch pricing', 'Meterline committed capacity (assumed discount)']) {
      expect(markup).toContain(label);
    }
  });

  it('formats headline numbers from the report totals', () => {
    const { report } = html([base]);
    const markup = renderToStaticMarkup(createElement(HeadlineNumbers, { totals: report.totals }));
    expect(markup).toMatch(/\$[\d,]+/);
    expect(markup).toContain('a month');
  });

  it('is honest for an already-efficient setup: says so, and does not promote Meterline savings as a win', () => {
    const efficient: WorkloadLine = { ...base, modelId: 'claude-haiku-5-5', task: 'classification_extraction', quality: 'cheapest_that_works', requestsPerMonth: 100_000, avgInputTokens: 500, avgOutputTokens: 20, repeatedPrefixShare: 0, batchableShare: 0 };
    const { report, markup } = html([efficient]);
    expect(report.verdict).toBe('already_efficient');
    expect(markup).toContain('Your setup is already efficient');
    expect(markup).toMatch(/rather say so than invent savings/);
    expect(markup).not.toContain('Big savings are available');
  });

  it('flags models whose price is still being re-verified', () => {
    const { markup } = html([{ ...base, modelId: 'llama-3.1-8b' }]);
    expect(markup).toContain('still being re-verified');
    expect(markup).toContain('Llama 3.1 8B on Groq');
    expect(html([{ ...base, modelId: 'claude-sonnet-5-5', quality: 'must_stay_frontier' }]).markup).not.toContain('still being re-verified');
  });

  it('never shows or prefills a visitor email or company on the public page', () => {
    const { markup } = html([base]);
    const inputs = [...markup.matchAll(/<input\b[^>]*>/g)].map((m) => m[0]);
    for (const tag of inputs.filter((t) => /name="(email|company|role)"/.test(t))) expect(tag).not.toMatch(/\bvalue=/);
    expect(markup).not.toMatch(/@[a-z0-9-]+\.[a-z]{2,}/i);
  });
});

describe('verdict messaging', () => {
  const totals = (monthly: number, committed: number): Report['totals'] => ({
    currentMonthly: 10_000, optimizedMonthly: 10_000 - monthly, monthlySavings: monthly, annualSavings: monthly * 12,
    byLever: { downgrade: monthly - committed, routing: 0, caching: 0, batch: 0, committed },
  });
  it('speaks differently for each outcome and only invites Meterline when savings are real', () => {
    expect(verdictCopy('high_savings', totals(3000, 600)).body).toMatch(/Meterline/);
    expect(verdictCopy('moderate', totals(500, 100)).title).toMatch(/Worthwhile/);
    expect(verdictCopy('low_savings', totals(40, 8)).body).toMatch(/not stretched the numbers|have not stretched/);
    expect(verdictCopy('already_efficient', totals(200, 200)).tone).toBe('neutral');
  });
});
