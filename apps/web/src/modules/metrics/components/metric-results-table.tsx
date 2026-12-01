'use client';

import { MetricResultSortField, type MetricUnit, Permission } from '@tomato/constants';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@tomato/ui';
import type { DimensionValue, MetricResultView } from '@tomato/types';
import Link from 'next/link';
import { RequirePermission } from '@/modules/auth';
import { GateStatusBadge } from '@/modules/analyses';
import { DimensionChips, LookupText, useLookupText } from '@/modules/lookups';
import { expandSubject } from '@/shared/lib/subject';
import { LinkTableRow } from '@/shared/components/link-table-row';
import { SortableTableHead } from '@/shared/components/sortable-table-head';
import { SortTable } from '@/shared/lib/sort.constants';
import { formatMetricValue } from '../format-metric-value';
import { metricBreakdownLabel, metricSeriesKey, metricSeriesLabel } from '../metric-series';
import { AGGREGATE_LABEL, METRIC_LABEL, METRIC_UNIT_LABEL, VIOLATION_PHRASE } from '../metrics.constants';

interface MetricResultsTableProps {
  results: MetricResultView[];
  pickedKeys: string[];
  pickedUnit: MetricUnit | undefined;
  onToggle: (result: MetricResultView) => void;
  ordering: string | undefined;
  sortHref: (ordering: string | undefined) => string;
  /** Link of the results filtered by one more dimension value */
  dimensionHref: (dimension: DimensionValue) => string;
}

export function MetricResultsTable({ results, pickedKeys, pickedUnit, onToggle, ordering, sortHref, dimensionHref }: MetricResultsTableProps) {
  const lookupText = useLookupText();

  return (
    <div className="rounded-lg border bg-card shadow-card">
      <Table className="table-fixed">
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <span className="sr-only">Show in trend chart</span>
            </TableHead>
            <SortableTableHead field={MetricResultSortField.METRIC} cacheKey={SortTable.METRIC_RESULTS} ordering={ordering} href={sortHref} scroll={false} className="w-1/5">
              Metric
            </SortableTableHead>
            <SortableTableHead field={MetricResultSortField.SUBJECT} cacheKey={SortTable.METRIC_RESULTS} ordering={ordering} href={sortHref} scroll={false} className="w-1/4">
              Endpoint
            </SortableTableHead>
            <SortableTableHead field={MetricResultSortField.VALUE} cacheKey={SortTable.METRIC_RESULTS} ordering={ordering} href={sortHref} scroll={false} className="w-28 text-right">
              Value
            </SortableTableHead>
            <SortableTableHead field={MetricResultSortField.UNIT} cacheKey={SortTable.METRIC_RESULTS} ordering={ordering} href={sortHref} scroll={false} className="w-20">
              Unit
            </SortableTableHead>
            <TableHead>Conditions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {results.map((result) => {
            const { id, metric, subject, value, dimensions, evaluations } = result;
            const key = metricSeriesKey(metric.id, subject);
            const isPicked = pickedKeys.includes(key);
            const isOtherUnit = pickedUnit !== undefined && pickedUnit !== metric.unit;
            return (
              <LinkTableRow key={id} href={`/metrics/${metric.id}`}>
                <TableCell>
                  <input
                    type="checkbox"
                    checked={isPicked}
                    disabled={!isPicked && isOtherUnit}
                    onChange={() => onToggle(result)}
                    aria-label={`Show ${lookupText(metricSeriesLabel(metric.type, subject))} in the trend chart`}
                    title={!isPicked && isOtherUnit ? 'Metrics with a different unit cannot share a chart' : undefined}
                  />
                </TableCell>
                <TableCell className="font-medium">
                  <RequirePermission
                    permission={Permission.MANAGER_METRIC}
                    fallback={
                      <span title={METRIC_LABEL[metric.type]} className="block truncate">
                        {METRIC_LABEL[metric.type]}
                      </span>
                    }
                  >
                    <Link href={`/metrics/${metric.id}`} title={METRIC_LABEL[metric.type]} className="block truncate hover:underline focus-ring rounded-sm">
                      {METRIC_LABEL[metric.type]}
                    </Link>
                  </RequirePermission>
                </TableCell>
                <TableCell className="font-mono text-xs">
                  <p className="truncate" title={subject ? expandSubject(subject) : undefined}>
                    {subject ? <LookupText text={expandSubject(subject)} /> : <span className="font-sans text-muted-foreground">All requests</span>}
                  </p>
                  <DimensionChips
                    dimensions={dimensions}
                    limit={3}
                    formatMeasure={(measure) => formatMetricValue(metric.unit, measure)}
                    hrefOf={dimensionHref}
                    titleOf={(dimension) => lookupText(metricBreakdownLabel(metric.type, subject, dimension))}
                  />
                </TableCell>
                <TableCell className="truncate text-right tabular-nums">{formatMetricValue(metric.unit, value)}</TableCell>
                <TableCell className="truncate text-muted-foreground">{METRIC_UNIT_LABEL[metric.unit]}</TableCell>
                <TableCell>
                  {evaluations.length === 0 ? (
                    <span className="text-muted-foreground">—</span>
                  ) : (
                    <ul className="flex flex-col gap-1">
                      {evaluations.map((evaluation) => {
                        const phrase = `Fails ${VIOLATION_PHRASE[evaluation.operator]} ${formatMetricValue(metric.unit, evaluation.threshold)}${
                          evaluation.baseline !== null
                            ? ` over ${AGGREGATE_LABEL[evaluation.aggregate].toLowerCase()} of passed runs (${formatMetricValue(metric.unit, evaluation.baseline)})`
                            : ''
                        }`;
                        return (
                          <li key={`${evaluation.aggregate}-${evaluation.operator}-${evaluation.threshold}`} className="flex min-w-0 items-center gap-2">
                            <span className="shrink-0">
                              <GateStatusBadge status={evaluation.status} />
                            </span>
                            <span className="truncate text-xs text-muted-foreground" title={phrase}>
                              {phrase}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </TableCell>
              </LinkTableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
