'use client';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@tomato/ui';
import Link from 'next/link';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { LinkTableRow } from '@/shared/components/link-table-row';
import { PaginationBar } from '@/shared/components/pagination-bar';
import { StatusBadge } from '@/shared/components/status-badge';
import { TableSkeleton } from '@/shared/components/table-skeleton';
import { formatDateTime } from '@/shared/lib/format';
import { useJobHistories } from '../hooks/use-job-histories';
import { JOB_HISTORY_STATUS_STYLE, JOB_TRIGGER_LABEL } from '../job-histories.constants';
import { formatRunDuration } from '../job-histories.format';
import type { JobHistoryListParams } from '../job-histories.schemas';
import { jobHistoryHref } from '../job-history-href';

interface JobHistoriesProps {
  params: JobHistoryListParams;
  /** Link of the list with other params, e.g. another page */
  hrefOf: (params: JobHistoryListParams) => string;
  /** Runs of one job only; hides the job column */
  jobId?: string;
}

export function JobHistories({ params, hrefOf, jobId }: JobHistoriesProps) {
  const { data, error, isPending } = useJobHistories(jobId ? { ...params, jobId } : params);
  const hasFilters = Boolean((!jobId && params.jobId) || params.status || params.from || params.to);

  return (
    <section className="flex flex-col gap-4">
      {isPending ? <TableSkeleton /> : null}
      {error ? <ErrorState error={error} /> : null}
      {data?.items.length === 0 ? (
        <EmptyState title={hasFilters ? 'No run matches these filters' : 'No run yet'}>
          {hasFilters ? 'Clear a filter to see more.' : 'Runs appear here once the schedule fires or you run a job now.'}
        </EmptyState>
      ) : null}
      {data && data.items.length > 0 ? (
        <>
          <div className="rounded-lg border bg-card shadow-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Started</TableHead>
                  {jobId ? null : <TableHead>Job</TableHead>}
                  <TableHead>Trigger</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Tasks</TableHead>
                  <TableHead className="text-right">Duration</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map(({ id, job, trigger, status, taskCount, failedTaskCount, startedAt, finishedAt }) => (
                  <LinkTableRow key={id} href={jobHistoryHref(id)}>
                    <TableCell className="font-medium">
                      <Link href={jobHistoryHref(id)} className="hover:underline focus-ring rounded-sm">
                        {formatDateTime(startedAt)}
                      </Link>
                    </TableCell>
                    {jobId ? null : (
                      <TableCell>
                        <Link href={`/jobs/${job.id}`} className="hover:underline focus-ring rounded-sm">
                          {job.name}
                        </Link>
                      </TableCell>
                    )}
                    <TableCell className="text-muted-foreground">{JOB_TRIGGER_LABEL[trigger]}</TableCell>
                    <TableCell>
                      <StatusBadge style={JOB_HISTORY_STATUS_STYLE[status]} hasDot />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {failedTaskCount ? <span className="text-danger">{failedTaskCount} failed · </span> : null}
                      {taskCount}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">{formatRunDuration(startedAt, finishedAt) ?? '—'}</TableCell>
                  </LinkTableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <PaginationBar
            page={params.page}
            total={data.total}
            buildHref={(target) => hrefOf({ ...params, page: target })}
          />
        </>
      ) : null}
    </section>
  );
}
