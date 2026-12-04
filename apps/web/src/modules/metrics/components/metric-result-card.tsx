'use client';

import { MetricUnit, Permission } from '@tomato/constants';
import type { MetricEvaluationView, MetricResultView } from '@tomato/types';
import { Checkbox, cn } from '@tomato/ui';
import Link from 'next/link';
import { GateStatusBadge } from '@/modules/analyses';
import { RequirePermission } from '@/modules/auth';
import { RichText } from '@/shared/components/rich-text';
import { SubjectContent } from '@/shared/components/subject-content';
import { formatMetricValue } from '../format-metric-value';
import { metricSeriesLabel } from '../metric-series';
import { AGGREGATE_LABEL, METRIC_LABEL, METRIC_UNIT_LABEL, VIOLATION_PHRASE } from '../metrics.constants';

interface MetricResultCardProps {
  result: MetricResultView;
  /** Shown in the trend chart */
  isPicked: boolean;
  /** Another unit is in the trend chart, so this one can't join it */
  isOtherUnit: boolean;
  onToggle: () => void;
}

export function MetricResultCard({ result, isPicked, isOtherUnit, onToggle }: MetricResultCardProps) {
  const { metric, subject, value, evaluations } = result;
  const label = METRIC_LABEL[metric.type];
  const isLocked = !isPicked && isOtherUnit;

  return (
    <article
      className={cn(
        'flex gap-3 rounded-lg border bg-card p-4 shadow-card transition-colors hover:border-primary/40',
        isPicked && 'border-primary bg-primary/5',
      )}
    >
      <Checkbox
        aria-label={`Show ${metricSeriesLabel(metric.type, subject)} in the trend chart`}
        title={isLocked ? 'Metrics with a different unit cannot share a chart' : 'Show in the trend chart'}
        checked={isPicked}
        disabled={isLocked}
        onCheckedChange={onToggle}
        className="mt-1"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <RequirePermission permission={Permission.MANAGER_METRIC} fallback={<span className="text-sm font-medium">{label}</span>}>
            <Link href={`/metrics/${metric.id}`} className="rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-ring">
              {label}
            </Link>
          </RequirePermission>
          <MetricValue unit={metric.unit} value={value} />
        </div>
        {subject ? <SubjectContent subject={subject} /> : <p className="text-sm text-muted-foreground">All requests</p>}
        {evaluations.length > 0 ? (
          <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground">
            {evaluations.map((evaluation) => (
              <li key={`${evaluation.aggregate}-${evaluation.operator}-${evaluation.threshold}`} className="flex items-start gap-2">
                <span className="shrink-0">
                  <GateStatusBadge status={evaluation.status} />
                </span>
                <span className="min-w-0 leading-5">
                  <RichText text={conditionPhrase(metric.unit, evaluation)} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No condition</p>
        )}
      </div>
    </article>
  );
}

/** Number in bold and its unit always written after it, even for counts, in a pill colored by unit */
function MetricValue({ unit, value }: { unit: MetricUnit; value: number }) {
  const formatted = formatMetricValue(unit, value);
  const [, number = formatted, suffix = ''] = /^(-?[\d.,]+)\s?(.*)$/.exec(formatted) ?? [];

  return (
    <span className={cn('shrink-0 rounded-sm px-1.5 py-0.5 text-sm font-semibold tabular-nums', unitClassName(unit))}>
      {number}
      <span className="ml-0.5 font-normal opacity-80">{suffix || METRIC_UNIT_LABEL[unit]}</span>
    </span>
  );
}

/** Value colors by unit: durations blue, percentages orange, counts accent */
function unitClassName(unit: MetricUnit) {
  switch (unit) {
    case MetricUnit.MILLISECOND:
      return 'bg-info-soft text-info-soft-foreground';
    case MetricUnit.PERCENT:
      return 'bg-warning-soft text-warning-soft-foreground';
    default:
      return 'bg-accent-soft text-accent-soft-foreground';
  }
}

const conditionPhrase = (unit: MetricUnit, { operator, threshold, baseline, aggregate }: MetricEvaluationView) =>
  `Fails ${VIOLATION_PHRASE[operator]} ${formatMetricValue(unit, threshold)}${
    baseline !== null ? ` over ${AGGREGATE_LABEL[aggregate].toLowerCase()} of passed runs (${formatMetricValue(unit, baseline)})` : ''
  }`;
