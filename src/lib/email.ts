import { usd } from './format';
import type { Verdict } from '@/types/report';

/** The report email contains only a link and three numbers. Never the company, role or spend band. */

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface ReportEmailInput {
  to: string;
  reportUrl: string;
  annualSavings: number;
  monthlySavings: number;
  currentMonthly: number;
  verdict: Verdict;
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

export function buildReportEmail(i: ReportEmailInput): EmailMessage {
  const efficient = i.verdict === 'already_efficient' || i.verdict === 'low_savings';
  const headline = efficient
    ? 'Your setup is already efficient. We did not find meaningful savings.'
    : `You could save about ${usd(i.annualSavings)} a year (${usd(i.monthlySavings)} a month).`;
  const subject = efficient ? 'Your Trimline report: already efficient' : `Your Trimline report: ${usd(i.annualSavings)} a year`;
  const url = escapeHtml(i.reportUrl);
  const text = [
    headline,
    `Current spend: ${usd(i.currentMonthly)} a month.`,
    '',
    `Open your report: ${i.reportUrl}`,
    '',
    'You received this because you entered your address on Trimline. We will not add you to a newsletter. Estimates use published list prices and are not quotes.',
  ].join('\n');
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#0f172a">
<h1 style="font-size:20px;margin:0 0 12px">${escapeHtml(headline)}</h1>
<p style="margin:0 0 16px">Current spend: ${usd(i.currentMonthly)} a month.</p>
<p style="margin:0 0 24px"><a href="${url}" style="background:#047857;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Open your report</a></p>
<p style="font-size:13px;color:#475569;margin:0">If the button does not work, copy this address: ${url}</p>
<p style="font-size:13px;color:#475569;margin-top:16px">You received this because you entered your address on Trimline. We will not add you to a newsletter. Estimates use published list prices and are not quotes.</p>
</div>`;
  return { to: i.to, subject, html, text };
}

/** Sends through Resend's HTTP API. Returns false instead of throwing; the key is never logged. */
export async function sendWithResend(
  msg: EmailMessage,
  opts: { apiKey?: string; from: string; fetchImpl?: typeof fetch },
): Promise<boolean> {
  if (!opts.apiKey) return false;
  try {
    const res = await (opts.fetchImpl ?? fetch)('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${opts.apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: opts.from, to: [msg.to], subject: msg.subject, html: msg.html, text: msg.text }),
    });
    if (!res.ok) console.error('email send failed with status', res.status);
    return res.ok;
  } catch {
    console.error('email send failed: network error');
    return false;
  }
}
