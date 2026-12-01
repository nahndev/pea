'use client';

import { LookupSortField } from '@tomato/constants';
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
import { useLookups } from '../hooks/use-lookups';
import { DIMENSION_TYPE_LABEL } from '../lookups.constants';
import type { LookupListParams } from '../lookups.schemas';

interface LookupListViewProps {
  params: LookupListParams;
}

export function LookupListView({ params }: LookupListViewProps) {
  const { data, error, isPending } = useLookups(params);
  const sortHref = (next: string | undefined) => buildHref('/lookups', { ordering: next });

  return (
    <section className="flex flex-col gap-4">
      {isPending ? <TableSkeleton /> : null}
      {error ? <ErrorState error={error} /> : null}
      {data?.length === 0 ? <EmptyState title="No lookup yet">Add a lookup to show a name instead of a raw value, e.g. a tenant name for its id.</EmptyState> : null}
      {data && data.length > 0 ? (
        <div className="rounded-lg border bg-card shadow-card">
          <Table>
            <TableHeader>
              <TableRow>
                <SortableTableHead field={LookupSortField.TYPE} cacheKey={SortTable.LOOKUPS} ordering={params.ordering} href={sortHref}>
                  Dimension
                </SortableTableHead>
                <SortableTableHead field={LookupSortField.VALUE} cacheKey={SortTable.LOOKUPS} ordering={params.ordering} href={sortHref}>
                  Value
                </SortableTableHead>
                <SortableTableHead field={LookupSortField.DISPLAY} cacheKey={SortTable.LOOKUPS} ordering={params.ordering} href={sortHref}>
                  Display
                </SortableTableHead>
                <SortableTableHead field={LookupSortField.UPDATED_AT} cacheKey={SortTable.LOOKUPS} ordering={params.ordering} href={sortHref}>
                  Updated
                </SortableTableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map(({ id, type, value, display, updatedAt }) => (
                <LinkTableRow key={id} href={`/lookups/${id}`}>
                  <TableCell>
                    {DIMENSION_TYPE_LABEL[type]} <span className="font-mono text-xs text-muted-foreground">{type}</span>
                  </TableCell>
                  <TableCell className="break-all font-mono text-xs text-muted-foreground">{value}</TableCell>
                  <TableCell className="font-medium">
                    <Link href={`/lookups/${id}`} className="hover:underline focus-ring rounded-sm">
                      {display}
                    </Link>
                  </TableCell>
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
