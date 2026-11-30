'use client';

import { LogSourceSortField } from '@tomato/constants';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@tomato/ui';
import Link from 'next/link';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { LinkTableRow } from '@/shared/components/link-table-row';
import { SortableTableHead } from '@/shared/components/sortable-table-head';
import { TableSkeleton } from '@/shared/components/table-skeleton';
import { formatDateTime } from '@/shared/lib/format';
import { buildHref } from '@/shared/lib/pagination';
import { SortTable } from '@/shared/lib/sort.constants';
import { useLogSources } from '../hooks/use-log-sources';
import type { LogSourceListParams } from '../log-sources.schemas';

interface LogSourceListViewProps {
  params: LogSourceListParams;
}

export function LogSourceListView({ params }: LogSourceListViewProps) {
  const { data, error, isPending } = useLogSources(params);
  const sortHref = (next: string | undefined) => buildHref('/log-sources', { ordering: next });

  return (
    <section className="flex flex-col gap-4">
      {isPending ? <TableSkeleton /> : null}
      {error ? <ErrorState error={error} /> : null}
      {data?.length === 0 ? <EmptyState title="No log source yet">Add a log source to tell jobs where to load log files from.</EmptyState> : null}
      {data && data.length > 0 ? (
        <div className="rounded-lg border bg-card shadow-card">
          <Table>
            <TableHeader>
              <TableRow>
                <SortableTableHead field={LogSourceSortField.NAME} cacheKey={SortTable.LOG_SOURCES} ordering={params.ordering} href={sortHref}>
                  Name
                </SortableTableHead>
                <SortableTableHead field={LogSourceSortField.FILE_PATTERN} cacheKey={SortTable.LOG_SOURCES} ordering={params.ordering} href={sortHref}>
                  File
                </SortableTableHead>
                <SortableTableHead field={LogSourceSortField.JOB_COUNT} cacheKey={SortTable.LOG_SOURCES} ordering={params.ordering} href={sortHref} className="text-right">
                  Jobs
                </SortableTableHead>
                <SortableTableHead field={LogSourceSortField.UPDATED_AT} cacheKey={SortTable.LOG_SOURCES} ordering={params.ordering} href={sortHref}>
                  Updated
                </SortableTableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map(({ id, name, filePattern, jobCount, updatedAt }) => (
                <LinkTableRow key={id} href={`/log-sources/${id}`}>
                  <TableCell className="font-medium">
                    <Link href={`/log-sources/${id}`} className="hover:underline focus-ring rounded-sm">
                      {name}
                    </Link>
                  </TableCell>
                  <TableCell className="break-all font-mono text-xs text-muted-foreground">{filePattern}</TableCell>
                  <TableCell className="text-right tabular-nums">{jobCount}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDateTime(updatedAt)}</TableCell>
                </LinkTableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </section>
  );
}
