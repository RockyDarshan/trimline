import { describe, expect, it } from 'vitest';
import { analyzeWorkload } from '@/lib/cost-engine';
import type { EmailMessage } from '@/lib/email';
import { EMAIL_GLOBAL_RULES, createLead, type LeadDeps, type StoredLead } from '@/lib/lead-service';
import { checkRateLimit, hashIp, memoryRateLimitStore } from '@/lib/rate-limit';
import type { StoredReport } from '@/types/report';
import type { WorkloadLine } from '@/types/workload';

const line: WorkloadLine = {
  id: 'l1', label: 'Support bot', modelId: 'gpt-6.3-astra', requestsPerMonth: 40_000, avgInputTokens: 3500, avgOutputTokens: 300,
  task: 'chat', quality: 'good_enough', repeatedPrefixShare: 0.6, batchableShare: 0, sources: {},
};
const REPORT_ID = 'AbCdEfGh12';
const stored: StoredReport = { report: analyzeWorkload([line], { id: REPORT_ID, createdAt: '2026-12-19T00:00:00.000Z' }), lines: [line] };
const NOW = Date.UTC(2026, 11, 19, 10, 0, 0);

function setup(over: Partial<LeadDeps> = {}) {
  const saved: StoredLead[] = [];
  const sent: EmailMessage[] = [];
  const rates = memoryRateLimitStore();
  const deps: LeadDeps = {
    checkRate: (rules, subject) => checkRateLimit(rates, subject, rules, NOW),
    hash: (v) => hashIp(v, 'salt'),
    loadReport: async (id) => (id === REPORT_ID ? stored : null),
    saveLead: async (l) => { saved.push(l); return saved.filter((x) => x.email === l.email && x.intent === l.intent).length > 1 ? 'duplicate' : 'created'; },
    sendEmail: async (m) => { sent.push(m); return true; },
    origin: 'https://trimline.example',
    ...over,
  };
  return { deps, saved, sent };
}
const body = (o: Record<string, unknown> = {}) => ({ email: 'Jane@Example.com', reportId: REPORT_ID, intent: 'save_report', ...o });

describe('lead capture', () => {
  it('stores the lead and emails a link to the report, without company or role in the email', async () => {
    const { deps, saved, sent } = setup();
    const r = await createLead(deps, 'ip-1', body({ company: 'Acme Corp', role: 'CTO', spendBand: '5k_20k' }));
    expect(r).toMatchObject({ ok: true, emailSent: true, duplicate: false });
    expect(saved[0]).toMatchObject({ email: 'jane@example.com', company: 'Acme Corp', role: 'CTO', spendBand: '5k_20k', reportId: REPORT_ID });
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe('jane@example.com');
    expect(sent[0]?.text).toContain(`https://trimline.example/r/${REPORT_ID}`);
    expect(sent[0]?.html).toContain(`https://trimline.example/r/${REPORT_ID}`);
    expect(JSON.stringify(sent[0])).not.toMatch(/Acme|CTO|5k_20k/);
  });

  it('silently ignores bots that fill the hidden field: nothing stored, nothing sent', async () => {
    const { deps, saved, sent } = setup();
    const r = await createLead(deps, 'ip-1', body({ website: 'http://spam.example', email: 'not-even-an-email' }));
    expect(r.ok).toBe(true);
    expect(saved).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it('rejects bad input before touching any limiter or storage', async () => {
    const { deps, saved } = setup({ checkRate: async () => { throw new Error('should not be called'); } });
    for (const bad of [null, {}, body({ email: 'nope' }), body({ intent: 'subscribe_me' }), body({ reportId: "x'; drop table leads;--" }), body({ spendBand: 'a lot' })]) {
      expect(await createLead(deps, 'ip', bad)).toMatchObject({ ok: false, status: 400 });
    }
    expect(saved).toHaveLength(0);
  });

  it('refuses a report id that does not exist', async () => {
    const { deps, saved } = setup();
    expect(await createLead(deps, 'ip', body({ reportId: 'ZZZZZZZZZZ' }))).toMatchObject({ ok: false, status: 404, reason: 'not_found' });
    expect(saved).toHaveLength(0);
  });

  it('limits each connection to 5 sign-ups an hour', async () => {
    const { deps } = setup();
    for (let i = 0; i < 5; i++) expect((await createLead(deps, 'same-ip', body({ email: `u${i}@example.com` }))).ok).toBe(true);
    expect(await createLead(deps, 'same-ip', body({ email: 'u9@example.com' }))).toMatchObject({ ok: false, status: 429 });
  });

  it('limits emails to one address to 3 a day, even from different connections (no mail-bombing)', async () => {
    const { deps, sent } = setup();
    for (let i = 0; i < 3; i++) expect((await createLead(deps, `ip-${i}`, body())).ok).toBe(true);
    expect(await createLead(deps, 'ip-9', body())).toMatchObject({ ok: false, status: 429 });
    expect(sent).toHaveLength(3);
  });

  it('stays under the daily email allowance: leads are still saved, but nothing more is sent', async () => {
    const { deps, saved, sent } = setup();
    const limit = EMAIL_GLOBAL_RULES[0]!.limit;
    let notEmailed = 0;
    for (let i = 0; i < limit + 5; i++) {
      const r = await createLead(deps, `ip-${i}`, body({ email: `user${i}@example.com` }));
      if (r.ok && !r.emailSent) notEmailed++;
    }
    expect(sent).toHaveLength(limit);
    expect(notEmailed).toBe(5);
    expect(saved).toHaveLength(limit + 5);
  });

  it('fails closed when the limiter or database is down, and sends nothing', async () => {
    for (const over of [{ checkRate: async () => { throw new Error('down'); } }, { saveLead: async () => { throw new Error('down'); } }]) {
      const { deps, sent } = setup(over as Partial<LeadDeps>);
      expect(await createLead(deps, 'ip', body())).toMatchObject({ ok: false, status: 503, reason: 'unavailable' });
      expect(sent).toHaveLength(0);
    }
  });

  it('keeps the lead and tells the truth when the email cannot be sent', async () => {
    const { deps, saved } = setup({ sendEmail: async () => false });
    const r = await createLead(deps, 'ip', body());
    expect(saved).toHaveLength(1);
    expect(r).toMatchObject({ ok: true, emailSent: false });
    if (r.ok) expect(r.message).toMatch(/could not send the email/i);
  });

  it('records a price-drop signup without sending any email', async () => {
    const { deps, saved, sent } = setup();
    const r = await createLead(deps, 'ip', body({ intent: 'price_alert' }));
    expect(r).toMatchObject({ ok: true, emailSent: false });
    expect(saved[0]?.intent).toBe('price_alert');
    expect(sent).toHaveLength(0);
  });

  it('remembers a call request only for saved reports, and acknowledges it', async () => {
    const a = setup();
    const r = await createLead(a.deps, 'ip', body({ wantsCall: true }));
    expect(a.saved[0]?.wantsCall).toBe(true);
    if (r.ok) expect(r.message).toMatch(/call with Meterline/);
    const b = setup();
    await createLead(b.deps, 'ip', body({ intent: 'price_alert', wantsCall: true }));
    expect(b.saved[0]?.wantsCall).toBe(false);
  });

  it('treats a repeat sign-up as a duplicate but still allows a (limited) resend', async () => {
    const { deps, sent } = setup();
    await createLead(deps, 'ip-1', body());
    const again = await createLead(deps, 'ip-2', body());
    expect(again).toMatchObject({ ok: true, duplicate: true });
    expect(sent).toHaveLength(2);
  });
});
