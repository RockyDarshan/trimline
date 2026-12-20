import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyzeWorkload } from '@/lib/cost-engine';
import { buildReportEmail, sendWithResend } from '@/lib/email';
import { OG_SIZE, ogContent, renderOgImage } from '@/lib/og-image';
import { shareLinks } from '@/lib/share';
import { originFromHeaders } from '@/lib/site-url';
import type { StoredReport } from '@/types/report';
import type { WorkloadLine } from '@/types/workload';

const line: WorkloadLine = {
  id: 'l1', label: 'Secret Project Name', modelId: 'gpt-6.3-astra', requestsPerMonth: 40_000, avgInputTokens: 3500, avgOutputTokens: 300,
  task: 'chat', quality: 'good_enough', repeatedPrefixShare: 0.6, batchableShare: 0, sources: {},
};
const stored = (l: WorkloadLine): StoredReport => ({ report: analyzeWorkload([l], { id: 'AbCdEfGh12', createdAt: '2026-12-19T00:00:00.000Z' }), lines: [l] });
const efficientLine: WorkloadLine = { ...line, modelId: 'claude-haiku-5-5', task: 'classification_extraction', quality: 'cheapest_that_works', requestsPerMonth: 100_000, avgInputTokens: 500, avgOutputTokens: 20, repeatedPrefixShare: 0 };

describe('report email', () => {
  const input = (verdict: 'high_savings' | 'already_efficient') => ({ to: 'a@b.com', reportUrl: 'https://trimline.example/r/AbCdEfGh12', annualSavings: 33_341, monthlySavings: 2_778, currentMonthly: 2_800, verdict });

  it('leads with the savings and the link', () => {
    const m = buildReportEmail(input('high_savings'));
    expect(m.subject).toContain('$33,341');
    expect(m.text).toContain('https://trimline.example/r/AbCdEfGh12');
    expect(m.html).toContain('href="https://trimline.example/r/AbCdEfGh12"');
  });

  it('does not claim savings for an efficient setup', () => {
    const m = buildReportEmail(input('already_efficient'));
    expect(m.subject).toMatch(/already efficient/i);
    expect(m.subject).not.toMatch(/\$33,341/);
    expect(m.text).toMatch(/did not find meaningful savings/);
  });

  it('escapes anything unsafe in the link', () => {
    const m = buildReportEmail({ ...input('high_savings'), reportUrl: 'https://x.example/r/a"><script>alert(1)</script>' });
    expect(m.html).not.toContain('<script>');
  });
});

describe('sending through Resend', () => {
  afterEach(() => vi.restoreAllMocks());
  const msg = buildReportEmail({ to: 'a@b.com', reportUrl: 'https://t.example/r/x', annualSavings: 1, monthlySavings: 1, currentMonthly: 1, verdict: 'high_savings' });

  it('does nothing without an API key', async () => {
    const f = vi.fn();
    expect(await sendWithResend(msg, { from: 'T <t@x.com>', fetchImpl: f as never })).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });

  it('sends the key as a bearer header (never in the body) and reports success', async () => {
    const f = vi.fn(async () => new Response('{}', { status: 200 }));
    expect(await sendWithResend(msg, { apiKey: 're_secret_123', from: 'T <t@x.com>', fetchImpl: f as never })).toBe(true);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer re_secret_123');
    expect(String(init.body)).not.toContain('re_secret_123');
    expect(JSON.parse(String(init.body))).toMatchObject({ from: 'T <t@x.com>', to: ['a@b.com'] });
  });

  it('returns false, never throws, and never logs the key when sending fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await sendWithResend(msg, { apiKey: 're_secret_123', from: 'f', fetchImpl: (async () => new Response('{}', { status: 403 })) as never })).toBe(false);
    expect(await sendWithResend(msg, { apiKey: 're_secret_123', from: 'f', fetchImpl: (async () => { throw new Error('offline re_secret_123'); }) as never })).toBe(false);
    expect(JSON.stringify(log.mock.calls)).not.toContain('re_secret_123');
  });
});

describe('sharing and the share image', () => {
  it('builds share links that carry the report address', () => {
    const l = shareLinks('https://t.example/r/abc', 'I could save $1,000 a year');
    expect(l.x).toContain('twitter.com/intent/tweet');
    expect(l.x).toContain(encodeURIComponent('https://t.example/r/abc'));
    expect(l.linkedin).toContain(encodeURIComponent('https://t.example/r/abc'));
  });

  it('builds absolute addresses from request headers', () => {
    expect(originFromHeaders(new Headers({ host: 'localhost:3000' }))).toBe('http://localhost:3000');
    expect(originFromHeaders(new Headers({ 'x-forwarded-host': 'trimline.app', 'x-forwarded-proto': 'https' }))).toBe('https://trimline.app');
  });

  it('puts the savings figure on the image, and never claims savings for an efficient setup or shows labels', () => {
    const big = ogContent(stored(line));
    expect(big.big).toMatch(/^Save \$[\d,]+ a year$/);
    expect(JSON.stringify(big)).not.toContain('Secret Project Name');
    const eff = ogContent(stored(efficientLine));
    expect(eff.big).toBe('Already efficient');
    expect(eff.sub).not.toMatch(/save/i);
    expect(ogContent(null).big).toMatch(/LLM bill/);
  });

  it('renders a real 1200x630 PNG, for a report and for the fallback', async () => {
    for (const s of [stored(line), null]) {
      const res = renderOgImage(s);
      expect(res.headers.get('content-type')).toBe('image/png');
      const bytes = new Uint8Array(await res.arrayBuffer());
      expect([...bytes.slice(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
      const view = new DataView(bytes.buffer);
      expect(view.getUint32(16)).toBe(OG_SIZE.width);
      expect(view.getUint32(20)).toBe(OG_SIZE.height);
    }
  });
});
