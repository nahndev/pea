'use client';

import { ResourceSortField } from '@tomato/constants';
import { buttonVariants, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@tomato/ui';
import { CopyIcon } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { LinkTableRow } from '@/shared/components/link-table-row';
import { SortableTableHead } from '@/shared/components/sortable-table-head';
import { TableSkeleton } from '@/shared/components/table-skeleton';
import { formatDateTime } from '@/shared/lib/format';
import { buildHref } from '@/shared/lib/pagination';
import { SortTable } from '@/shared/lib/sort.constants';
import { useResources } from '../hooks/use-resources';
import type { ResourceListParams } from '../resources.schemas';

interface ResourceListViewProps {
  params: ResourceListParams;
}

export function ResourceListView({ params }: ResourceListViewProps) {
  const { data, error, isPending } = useResources(params);
  const sortHref = (next: string | undefined) => buildHref('/resources', { ordering: next });

  return (
    <section className="flex flex-col gap-4">
      {isPending ? <TableSkeleton /> : null}
      {error ? <ErrorState error={error} /> : null}
      {data?.length === 0 ? <EmptyState title="No resource yet">Add a resource to tell jobs where to load log files from.</EmptyState> : null}
      {data && data.length > 0 ? (
        <div className="rounded-lg border bg-card shadow-card">
          <Table>
            <TableHeader>
              <TableRow>
                <SortableTableHead field={ResourceSortField.NAME} cacheKey={SortTable.RESOURCES} ordering={params.ordering} href={sortHref}>
                  Name
                </SortableTableHead>
                <SortableTableHead field={ResourceSortField.FILE_PATTERN} cacheKey={SortTable.RESOURCES} ordering={params.ordering} href={sortHref}>
                  File
                </SortableTableHead>
                <SortableTableHead field={ResourceSortField.JOB_COUNT} cacheKey={SortTable.RESOURCES} ordering={params.ordering} href={sortHref} className="text-right">
                  Jobs
                </SortableTableHead>
                <SortableTableHead field={ResourceSortField.UPDATED_AT} cacheKey={SortTable.RESOURCES} ordering={params.ordering} href={sortHref}>
                  Updated
                </SortableTableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map(({ id, name, filePattern, jobCount, updatedAt }) => (
                <LinkTableRow key={id} href={`/resources/${id}`}>
                  <TableCell className="font-medium">
                    <Link href={`/resources/${id}`} className="hover:underline focus-ring rounded-sm">
                      {name}
                    </Link>
                  </TableCell>
                  <TableCell className="break-all font-mono text-xs text-muted-foreground">{filePattern}</TableCell>
                  <TableCell className="text-right tabular-nums">{jobCount}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDateTime(updatedAt)}</TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={buildHref('/resources/new', { from: id })}
                      className={buttonVariants({ variant: 'ghost', intent: 'neutral', size: 'icon-sm' })}
                      aria-label={`Duplicate ${name}`}
                      title="Duplicate"
                    >
                      <CopyIcon aria-hidden />
                    </Link>
                  </TableCell>
                </LinkTableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </section>
  );
}
