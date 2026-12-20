import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ReportView } from '@/components/results/ReportView';
import { usd } from '@/lib/format';
import { loadReport } from '@/lib/report-store';
import { originFromHeaders } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

const load = cache((id: string) => loadReport(id));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const stored = await load(id).catch(() => null);
  if (!stored) return { title: 'Report not found | Trimline' };
  const { totals, verdict } = stored.report;
  const efficient = verdict === 'already_efficient' || verdict === 'low_savings';
  const title = efficient ? 'LLM cost report: already efficient | Trimline' : `LLM cost report: ${usd(totals.annualSavings)} a year in savings | Trimline`;
  const description = efficient
    ? `Trimline checked ${usd(totals.currentMonthly)} a month of LLM API spend and found no meaningful savings.`
    : `Estimated ${usd(totals.monthlySavings)} a month saved on LLM API spend of ${usd(totals.currentMonthly)} a month.`;
  return {
    title,
    description,
    openGraph: { title, description, type: 'website', siteName: 'Trimline' },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function ReportPage({ params }: Props) {
  const { id } = await params;
  const stored = await load(id);
  if (!stored) notFound();
  const reportUrl = `${originFromHeaders(await headers())}/r/${id}`;
  return <ReportView stored={stored} reportUrl={reportUrl} />;
}
