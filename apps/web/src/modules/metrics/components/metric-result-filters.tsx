'use client';

import { MetricEvaluationStatus } from '@tomato/constants';
import { GATE_STATUS_STYLE } from '@/modules/analyses';
import { FilterOption, FilterSection, FilterSidebar } from '@/shared/components/filter-sidebar';
import { buildHref } from '@/shared/lib/pagination';
import { expandSubject } from '@/shared/lib/subject';
import { useMetricResultFilters } from '../hooks/use-metrics';
import { METRIC_LABEL, METRIC_RESULTS_ANCHOR } from '../metrics.constants';
import type { MetricResultListParams } from '../metrics.schemas';

type FilterKey = 'metricType' | 'subjectUuid' | 'status';

interface MetricResultFiltersProps {
  analysisId: string;
  params: MetricResultListParams;
}

export function MetricResultFilters({ analysisId, params }: MetricResultFiltersProps) {
  const { data } = useMetricResultFilters(analysisId);
  const pathname = `/analyses/${analysisId}/metrics`;
  const hasFilters = Boolean(params.metricType || params.subjectUuid || params.status);
  const toHref = (query: Record<string, string | undefined>) => `${buildHref(pathname, query)}#${METRIC_RESULTS_ANCHOR}`;
  const hrefWith = (key: FilterKey, value: string) =>
    toHref({
      metricType: params.metricType,
      subjectUuid: params.subjectUuid,
      status: params.status,
      ordering: params.ordering,
      [key]: params[key] === value ? undefined : value,
    });

  return (
    <FilterSidebar label="Metric result filters" clearHref={hasFilters ? toHref({ ordering: params.ordering }) : undefined} scroll={false}>
      <FilterSection title="Status" isDefaultOpen>
        {Object.values(MetricEvaluationStatus).map((status) => (
          <FilterOption key={status} href={hrefWith('status', status)} isActive={params.status === status} style={GATE_STATUS_STYLE[status]} scroll={false} />
        ))}
      </FilterSection>
      <FilterSection title="Metric" isDefaultOpen isScrollable>
        {data?.metricTypes.map((type) => (
          <FilterOption key={type} href={hrefWith('metricType', type)} isActive={params.metricType === type} title={METRIC_LABEL[type]} scroll={false}>
            {METRIC_LABEL[type]}
          </FilterOption>
        ))}
      </FilterSection>
      <FilterSection title="Subject" isDefaultOpen={Boolean(params.subjectUuid)} isScrollable>
        {data?.subjects.map((subject) => {
          const text = expandSubject(subject);
          return (
            <FilterOption
              key={subject.uuid}
              href={hrefWith('subjectUuid', subject.uuid)}
              isActive={params.subjectUuid === subject.uuid}
              title={text}
              scroll={false}
            >
              <span className="font-mono text-xs">{text}</span>
            </FilterOption>
          );
        })}
      </FilterSection>
    </FilterSidebar>
  );
}
