'use client';

import { DimensionSortField, DimensionType } from '@tomato/constants';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Table, TableBody, TableCell, TableHeader, TableRow } from '@tomato/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { LinkTableRow } from '@/shared/components/link-table-row';
import { PaginationBar } from '@/shared/components/pagination-bar';
import { SortableTableHead } from '@/shared/components/sortable-table-head';
import { TableSkeleton } from '@/shared/components/table-skeleton';
import { formatDateTime } from '@/shared/lib/format';
import { buildHref } from '@/shared/lib/pagination';
import { SortTable } from '@/shared/lib/sort.constants';
import { ALL_TYPES, DIMENSION_TYPE_LABEL } from '../dimensions.constants';
import type { DimensionListParams } from '../dimensions.schemas';
import { useDimensions } from '../hooks/use-dimensions';

interface DimensionListViewProps {
  params: DimensionListParams;
}

export function DimensionListView({ params }: DimensionListViewProps) {
  const router = useRouter();
  const { data, error, isPending } = useDimensions(params);
  const { type, ordering } = params;
  const sortHref = (next: string | undefined) => buildHref('/dimensions', { type, ordering: next });

  return (
    <section className="flex flex-col gap-4">
      <Select value={type ?? ALL_TYPES} onValueChange={(value) => router.push(buildHref('/dimensions', { type: value === ALL_TYPES ? undefined : value, ordering }))}>
        <SelectTrigger aria-label="Filter by type" className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_TYPES}>All types</SelectItem>
          {Object.values(DimensionType).map((item) => (
            <SelectItem key={item} value={item}>
              {DIMENSION_TYPE_LABEL[item]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isPending ? <TableSkeleton /> : null}
      {error ? <ErrorState error={error} /> : null}
      {data?.total === 0 ? <EmptyState title="No dimension yet">Dimensions appear once an analysis reads ids such as tid or aid in its logs.</EmptyState> : null}
      {data && data.total > 0 ? (
        <>
          <div className="rounded-lg border bg-card shadow-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableTableHead field={DimensionSortField.TYPE} cacheKey={SortTable.DIMENSIONS} ordering={ordering} href={sortHref}>
                    Type
                  </SortableTableHead>
                  <SortableTableHead field={DimensionSortField.VALUE} cacheKey={SortTable.DIMENSIONS} ordering={ordering} href={sortHref}>
                    Value
                  </SortableTableHead>
                  <SortableTableHead field={DimensionSortField.ALIAS} cacheKey={SortTable.DIMENSIONS} ordering={ordering} href={sortHref}>
                    Alias
                  </SortableTableHead>
                  <SortableTableHead field={DimensionSortField.LAST_SEEN_AT} cacheKey={SortTable.DIMENSIONS} ordering={ordering} href={sortHref}>
                    Last seen
                  </SortableTableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map(({ id, type: dimensionType, value, alias, lastSeenAt }) => (
                  <LinkTableRow key={id} href={`/dimensions/${id}`}>
                    <TableCell>{DIMENSION_TYPE_LABEL[dimensionType]}</TableCell>
                    <TableCell className="break-all font-mono text-xs text-muted-foreground">{value}</TableCell>
                    <TableCell className="font-medium">
                      <Link href={`/dimensions/${id}`} className="hover:underline focus-ring rounded-sm">
                        {alias ?? <span className="font-normal text-muted-foreground">Add an alias</span>}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTime(lastSeenAt)}</TableCell>
                  </LinkTableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <PaginationBar page={params.page} total={data.total} buildHref={(target) => buildHref('/dimensions', { page: target > 1 ? target : undefined, type, ordering })} />
        </>
      ) : null}
    </section>
  );
}
