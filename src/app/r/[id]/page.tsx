import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ReportView } from '@/components/results/ReportView';
import { usd } from '@/lib/format';
import { loadReport } from '@/lib/report-store';

export const dynamic = 'force-dynamic';

const load = cache((id: string) => loadReport(id));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const stored = await load(id).catch(() => null);
  if (!stored) return { title: 'Report not found | Trimline' };
  const { totals } = stored.report;
  return {
    title: `LLM cost report: ${usd(totals.annualSavings)} a year in savings | Trimline`,
    description: `Estimated ${usd(totals.monthlySavings)} a month saved on LLM API spend of ${usd(totals.currentMonthly)} a month.`,
  };
}

export default async function ReportPage({ params }: Props) {
  const { id } = await params;
  const stored = await load(id);
  if (!stored) notFound();
  return <ReportView stored={stored} />;
}
