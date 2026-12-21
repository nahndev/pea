'use client';

import type { SpeedTestRunView } from '@tomato/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@tomato/ui';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { PaginationBar } from '@/shared/components/pagination-bar';
import { TableSkeleton } from '@/shared/components/table-skeleton';
import { getErrorMessage } from '@/shared/lib/error-messages';
import { formatDateTime } from '@/shared/lib/format';
import { buildHref } from '@/shared/lib/pagination';
import { useSpeedTestRuns } from '../hooks/use-speed-tests';
import { NETWORK_LOCATION_INFO, NETWORK_LOCATIONS } from '../network.constants';
import { formatMbps, speedOf } from '../network.format';

function ResultCell({ run, location }: { run: SpeedTestRunView; location: (typeof NETWORK_LOCATIONS)[number] }) {
  const result = run.results.find((item) => item.location === location);
  if (!result) return <span className="text-muted-foreground">{run.isRunning && run.locations.includes(location) ? 'Testing…' : '—'}</span>;
  if (result.errorCode) return <span className="text-danger" title={getErrorMessage(result.errorCode)}>Failed</span>;
  return (
    <span className="tabular-nums" title={[`Average ${formatMbps(result.bytesPerSecond ?? 0)}`, result.server].filter(Boolean).join(' · ')}>
      {formatMbps(speedOf(result))}
    </span>
  );
}

/** Saved runs, latest first */
export function SpeedTestHistory({ page }: { page: number }) {
  const { data, error, isLoading } = useSpeedTestRuns(page);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-medium">History</h2>
      {error ? <ErrorState error={error} title="Unable to load the history" /> : null}
      {isLoading ? <TableSkeleton /> : null}
      {data && data.total === 0 ? <EmptyState title="No speed test yet">Press Run test to measure the network.</EmptyState> : null}
      {data && data.total > 0 ? (
        <>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tested at</TableHead>
                  <TableHead>Run by</TableHead>
                  <TableHead>Size</TableHead>
                  {NETWORK_LOCATIONS.map((location) => (
                    <TableHead key={location}>{NETWORK_LOCATION_INFO[location].provider}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((run) => (
                  <TableRow key={run.id}>
                    <TableCell className="tabular-nums">{formatDateTime(run.createdAt)}</TableCell>
                    <TableCell>{run.user?.name ?? '—'}</TableCell>
                    <TableCell className="tabular-nums">{run.sizeMb} MB</TableCell>
                    {NETWORK_LOCATIONS.map((location) => (
                      <TableCell key={location}>
                        <ResultCell run={run} location={location} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <PaginationBar page={page} total={data.total} buildHref={(next) => buildHref('/', { page: next > 1 ? next : undefined })} />
        </>
      ) : null}
    </section>
  );
}
