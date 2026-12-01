import { MetricHistorySortField } from '@tomato/constants';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@tomato/ui';
import type { MetricHistoryItemView, MetricView } from '@tomato/types';
import Link from 'next/link';
import { GateStatusBadge } from '@/modules/analyses';
import { DimensionChips, LookupText } from '@/modules/lookups';
import { expandSubject } from '@/shared/lib/subject';
import { LinkTableRow } from '@/shared/components/link-table-row';
import { SortableTableHead } from '@/shared/components/sortable-table-head';
import { formatDateTime } from '@/shared/lib/format';
import { SortTable } from '@/shared/lib/sort.constants';
import { formatMetricValue } from '../format-metric-value';
import { VIOLATION_PHRASE } from '../metrics.constants';

interface MetricHistoryTableProps {
  metric: MetricView;
  items: MetricHistoryItemView[];
  ordering: string | undefined;
  sortHref: (ordering: string | undefined) => string;
}

export function MetricHistoryTable({ metric, items, ordering, sortHref }: MetricHistoryTableProps) {
  return (
    <div className="rounded-lg border bg-card shadow-card">
      <Table className="table-fixed">
        <TableHeader>
          <TableRow>
            <SortableTableHead field={MetricHistorySortField.ANALYSIS} cacheKey={SortTable.METRIC_HISTORY} ordering={ordering} href={sortHref} className="w-[28%]">
              Analysis
            </SortableTableHead>
            <SortableTableHead field={MetricHistorySortField.REPO} cacheKey={SortTable.METRIC_HISTORY} ordering={ordering} href={sortHref} className="w-[14%]">
              Repository
            </SortableTableHead>
            <SortableTableHead field={MetricHistorySortField.SUBJECT} cacheKey={SortTable.METRIC_HISTORY} ordering={ordering} href={sortHref}>
              Subject
            </SortableTableHead>
            <SortableTableHead field={MetricHistorySortField.VALUE} cacheKey={SortTable.METRIC_HISTORY} ordering={ordering} href={sortHref} className="w-28 text-right">
              Value
            </SortableTableHead>
            <TableHead className="w-44">Conditions</TableHead>
            <SortableTableHead field={MetricHistorySortField.CREATED_AT} cacheKey={SortTable.METRIC_HISTORY} ordering={ordering} href={sortHref} className="w-44">
              Measured
            </SortableTableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map(({ id, value, createdAt, subject, dimensions, analysis, evaluations }) => (
            <LinkTableRow key={id} href={`/analyses/${analysis.id}/metrics`}>
              <TableCell className="font-medium">
                <Link
                  href={`/analyses/${analysis.id}/metrics`}
                  title={analysis.title}
                  className="block truncate hover:underline focus-ring rounded-sm"
                >
                  {analysis.title}
                </Link>
              </TableCell>
              <TableCell>
                <Link
                  href={`/repos/${analysis.repo.slug}`}
                  title={analysis.repo.name}
                  className="block truncate text-muted-foreground hover:underline focus-ring rounded-sm"
                >
                  {analysis.repo.name}
                </Link>
              </TableCell>
              <TableCell className="font-mono text-xs">
                <p className="truncate" title={subject ? expandSubject(subject) : undefined}>
                  {subject ? <LookupText text={expandSubject(subject)} /> : <span className="font-sans text-muted-foreground">All</span>}
                </p>
                <DimensionChips dimensions={dimensions} limit={3} formatMeasure={(measure) => formatMetricValue(metric.unit, measure)} />
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatMetricValue(metric.unit, value)}</TableCell>
              <TableCell>
                {evaluations.length === 0 ? (
                  <span className="text-muted-foreground">—</span>
                ) : (
                  <ul className="flex flex-col gap-1">
                    {evaluations.map((evaluation) => (
                      <li
                        key={`${evaluation.aggregate}-${evaluation.operator}-${evaluation.threshold}`}
                        title={`Fails ${VIOLATION_PHRASE[evaluation.operator]} ${formatMetricValue(metric.unit, evaluation.threshold)}`}
                      >
                        <GateStatusBadge status={evaluation.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(createdAt)}</TableCell>
            </LinkTableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
