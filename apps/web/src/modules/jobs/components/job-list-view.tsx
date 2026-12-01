'use client';

import { JobSortField } from '@tomato/constants';
import type { JobSummary } from '@tomato/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@tomato/ui';
import Link from 'next/link';
import { RunJobButton } from '@/modules/job-histories';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { LinkTableRow } from '@/shared/components/link-table-row';
import { SortableTableHead } from '@/shared/components/sortable-table-head';
import { StatusBadge, type StatusStyle } from '@/shared/components/status-badge';
import { TableSkeleton } from '@/shared/components/table-skeleton';
import { formatDateTime } from '@/shared/lib/format';
import { buildHref } from '@/shared/lib/pagination';
import { SortTable } from '@/shared/lib/sort.constants';
import { describeCron } from '../cron-description';
import { useJobs } from '../hooks/use-jobs';
import { canRunManually, cronTriggersOf, isScheduled } from '../job-triggers';
import type { JobListParams } from '../jobs.schemas';

const statusOf = (job: JobSummary): StatusStyle => {
  if (isScheduled(job)) return { label: 'Scheduled', intent: 'success' };
  if (canRunManually(job)) return { label: 'Run only', intent: 'info' };
  return { label: 'Paused', intent: 'neutral' };
};

interface JobListViewProps {
  params: JobListParams;
  /** Other params of the page, kept in the sort links */
  extraParams?: Record<string, string | number | undefined>;
}

export function JobListView({ params, extraParams }: JobListViewProps) {
  const { data, error, isPending } = useJobs(params);
  const sortHref = (next: string | undefined) => buildHref('/jobs', { ...extraParams, ordering: next });

  return (
    <section className="flex flex-col gap-4">
      {isPending ? <TableSkeleton /> : null}
      {error ? <ErrorState error={error} /> : null}
      {data?.length === 0 ? <EmptyState title="No job yet">Add a job to run analyses on a schedule.</EmptyState> : null}
      {data && data.length > 0 ? (
        <div className="rounded-lg border bg-card shadow-card">
          <Table>
            <TableHeader>
              <TableRow>
                <SortableTableHead field={JobSortField.NAME} cacheKey={SortTable.JOBS} ordering={params.ordering} href={sortHref}>
                  Name
                </SortableTableHead>
                <SortableTableHead field={JobSortField.CRON_EXPRESSION} cacheKey={SortTable.JOBS} ordering={params.ordering} href={sortHref}>
                  Schedule
                </SortableTableHead>
                <SortableTableHead field={JobSortField.TASK_COUNT} cacheKey={SortTable.JOBS} ordering={params.ordering} href={sortHref} className="text-right">
                  Tasks
                </SortableTableHead>
                <SortableTableHead field={JobSortField.IS_ACTIVE} cacheKey={SortTable.JOBS} ordering={params.ordering} href={sortHref}>
                  Status
                </SortableTableHead>
                <SortableTableHead field={JobSortField.UPDATED_AT} cacheKey={SortTable.JOBS} ordering={params.ordering} href={sortHref}>
                  Updated
                </SortableTableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((job) => (
                <LinkTableRow key={job.id} href={`/jobs/${job.id}`}>
                  <TableCell className="font-medium">
                    <Link href={`/jobs/${job.id}`} className="hover:underline focus-ring rounded-sm">
                      {job.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      {cronTriggersOf(job).map(({ cronExpression, isActive }) => (
                        <div key={cronExpression} className={isActive ? undefined : 'text-muted-foreground line-through'}>
                          <div className="font-mono text-sm">{cronExpression}</div>
                          <div className="text-xs text-muted-foreground">{describeCron(cronExpression)}</div>
                        </div>
                      ))}
                      {cronTriggersOf(job).length ? null : <span className="text-sm text-muted-foreground">No schedule</span>}
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{job.taskCount}</TableCell>
                  <TableCell>
                    <StatusBadge style={statusOf(job)} hasDot />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDateTime(job.updatedAt)}</TableCell>
                  <TableCell className="text-right">{canRunManually(job) ? <RunJobButton jobId={job.id} isCompact /> : null}</TableCell>
                </LinkTableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </section>
  );
}
