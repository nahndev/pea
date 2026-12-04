'use client';

import type { MetricUnit } from '@tomato/constants';
import type { MetricResultView } from '@tomato/types';
import { Button, Skeleton } from '@tomato/ui';
import { ChartLineIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { PaginationBar } from '@/shared/components/pagination-bar';
import { SortSelect } from '@/shared/components/sort-select';
import { buildHref } from '@/shared/lib/pagination';
import { SortTable } from '@/shared/lib/sort.constants';
import { useMetricResults } from '../hooks/use-metrics';
import { formatSeriesParam, metricSeriesKey, type PickedSeries } from '../metric-series';
import { METRIC_RESULT_SORT_FIELD_LABEL, METRIC_RESULTS_ANCHOR } from '../metrics.constants';
import type { MetricResultListParams } from '../metrics.schemas';
import { MetricResultFilters } from './metric-result-filters';
import { MetricResultCard } from './metric-result-card';

interface MetricsViewProps {
  analysisId: string;
  params: MetricResultListParams;
}

interface PickedResult extends PickedSeries {
  unit: MetricUnit;
}

export function MetricsView({ analysisId, params }: MetricsViewProps) {
  const { page, metricType, subjectUuid, status, ordering } = params;
  const { data: results, error, isPending } = useMetricResults(analysisId, params);
  const [picked, setPicked] = useState<PickedResult[]>([]);
  const pathname = `/analyses/${analysisId}/metrics`;
  const hasFilters = Boolean(metricType || subjectUuid || status);

  const toggle = ({ metric, subject, evaluations }: MetricResultView) => {
    const key = metricSeriesKey(metric.id, subject);
    setPicked((current) =>
      current.some((item) => item.key === key)
        ? current.filter((item) => item.key !== key)
        : [...current, { key, unit: metric.unit, limit: evaluations[0]?.threshold }],
    );
  };

  if (error) return <ErrorState error={error} />;
  if (isPending) {
    return (
      <div data-wide className="flex flex-col gap-4">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-36 w-full" />
      </div>
    );
  }
  if (results.total === 0 && !hasFilters) {
    return <EmptyState title="No metrics yet">Metrics appear once the analysis has finished.</EmptyState>;
  }

  return (
    <div data-wide className="flex flex-col gap-6">
      <section className="flex flex-col gap-3" aria-labelledby={METRIC_RESULTS_ANCHOR}>
        <h2 id={METRIC_RESULTS_ANCHOR} className="scroll-mt-4 text-lg font-semibold">
          Results
        </h2>
        <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-4 lg:h-[calc(100svh-2rem)] lg:self-start lg:pr-2">
            <MetricResultFilters analysisId={analysisId} params={params} />
          </aside>
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-4 py-2.5 shadow-card">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground tabular-nums">{results.total}</span> results
                </p>
                {picked.length > 0 ? (
                  <>
                    <Button asChild size="sm">
                      <Link href={`/analyses/${analysisId}?${new URLSearchParams({ series: formatSeriesParam(picked) })}`}>
                        <ChartLineIcon />
                        Show in trend chart ({picked.length})
                      </Link>
                    </Button>
                    <Button variant="ghost" intent="neutral" size="sm" onClick={() => setPicked([])}>
                      Clear
                    </Button>
                  </>
                ) : null}
              </div>
              <SortSelect
                labels={METRIC_RESULT_SORT_FIELD_LABEL}
                cacheKey={SortTable.METRIC_RESULTS}
                ordering={ordering}
                href={(next) => `${buildHref(pathname, { metricType, subjectUuid, status, ordering: next })}#${METRIC_RESULTS_ANCHOR}`}
                scroll={false}
              />
            </div>
            {results.total === 0 ? (
              <EmptyState title="No result matches these filters">Clear a filter to see more.</EmptyState>
            ) : (
              <>
                {results.items.map((result) => {
                  const key = metricSeriesKey(result.metric.id, result.subject);
                  const pickedUnit = picked[0]?.unit;
                  return (
                    <MetricResultCard
                      key={result.id}
                      result={result}
                      isPicked={picked.some((item) => item.key === key)}
                      isOtherUnit={pickedUnit !== undefined && pickedUnit !== result.metric.unit}
                      onToggle={() => toggle(result)}
                    />
                  );
                })}
                <PaginationBar
                  page={page}
                  total={results.total}
                  buildHref={(target) =>
                    `${buildHref(pathname, { page: target > 1 ? target : undefined, metricType, subjectUuid, status, ordering })}#${METRIC_RESULTS_ANCHOR}`
                  }
                />
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
