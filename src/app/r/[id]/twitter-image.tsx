import { renderOgImage } from '@/lib/og-image';
import { loadReport } from '@/lib/report-store';

export const alt = 'Trimline LLM cost report';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const stored = await loadReport(id).catch(() => null);
  return renderOgImage(stored);
}
