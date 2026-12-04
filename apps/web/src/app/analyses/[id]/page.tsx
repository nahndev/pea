import type { Metadata } from 'next';
import { MetricTrendsView, metricTrendParamsSchema } from '@/modules/metrics';

export const metadata: Metadata = { title: 'Analysis overview' };

interface AnalysisPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AnalysisPage({ params, searchParams }: AnalysisPageProps) {
  const { id: analysisId } = await params;
  const filters = metricTrendParamsSchema.parse(await searchParams);

  return <MetricTrendsView analysisId={analysisId} params={filters} />;
}
