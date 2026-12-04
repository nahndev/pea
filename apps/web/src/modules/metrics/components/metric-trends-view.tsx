'use client';

import { Skeleton } from '@tomato/ui';
import { useRouter } from 'next/navigation';
import { useAnalysis } from '@/modules/analyses';
import { useMetricSummaries } from '../hooks/use-metrics';
import { parseSeriesParam } from '../metric-series';
import type { MetricTrendParams } from '../metrics.schemas';
import { MetricSummaryCards } from './metric-summary-cards';
import { TrendChartBySchema } from './trend-chart.factory';

interface MetricTrendsViewProps {
  analysisId: string;
  params: MetricTrendParams;
}

/** Overview of an analysis: its metric summaries, then the trend of the series picked on the metrics tab (default ones otherwise) */
export function MetricTrendsView({ analysisId, params }: MetricTrendsViewProps) {
  const router = useRouter();
  const { data: summaries, isPending } = useMetricSummaries(analysisId);
  const { data: analysis } = useAnalysis(analysisId);
  const picked = parseSeriesParam(params.series);

  const limits: Record<string, number> = {};
  for (const { key, limit } of picked) if (limit !== undefined) limits[key] = limit;

  return (
    <div data-wide className="flex flex-col gap-6">
      {isPending ? <Skeleton className="h-32 w-full" /> : null}
      {summaries ? <MetricSummaryCards summaries={summaries} /> : null}
      {analysis ? (
        <TrendChartBySchema
          schema={analysis.schema}
          repoId={analysis.repo.id}
          picks={picked.map(({ key }) => key)}
          limits={limits}
          onClear={() => router.push(`/analyses/${analysisId}`)}
        />
      ) : (
        <Skeleton className="h-80 w-full" />
      )}
    </div>
  );
}
