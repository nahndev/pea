'use client';

import { IdentitySortField, IdentityType } from '@tomato/constants';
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
import { ALL_TYPES, IDENTITY_TYPE_LABEL } from '../identities.constants';
import type { IdentityListParams } from '../identities.schemas';
import { useIdentities } from '../hooks/use-identities';

interface IdentityListViewProps {
  params: IdentityListParams;
}

export function IdentityListView({ params }: IdentityListViewProps) {
  const router = useRouter();
  const { data, error, isPending } = useIdentities(params);
  const { type, ordering } = params;
  const sortHref = (next: string | undefined) => buildHref('/identities', { type, ordering: next });

  return (
    <section className="flex flex-col gap-4">
      <Select value={type ?? ALL_TYPES} onValueChange={(value) => router.push(buildHref('/identities', { type: value === ALL_TYPES ? undefined : value, ordering }))}>
        <SelectTrigger aria-label="Filter by type" className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_TYPES}>All types</SelectItem>
          {Object.values(IdentityType).map((item) => (
            <SelectItem key={item} value={item}>
              {IDENTITY_TYPE_LABEL[item]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isPending ? <TableSkeleton /> : null}
      {error ? <ErrorState error={error} /> : null}
      {data?.total === 0 ? <EmptyState title="No identity yet">Identities appear once an analysis reads ids such as tid or aid in its logs.</EmptyState> : null}
      {data && data.total > 0 ? (
        <>
          <div className="rounded-lg border bg-card shadow-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableTableHead field={IdentitySortField.TYPE} cacheKey={SortTable.IDENTITIES} ordering={ordering} href={sortHref}>
                    Type
                  </SortableTableHead>
                  <SortableTableHead field={IdentitySortField.VALUE} cacheKey={SortTable.IDENTITIES} ordering={ordering} href={sortHref}>
                    Value
                  </SortableTableHead>
                  <SortableTableHead field={IdentitySortField.ALIAS} cacheKey={SortTable.IDENTITIES} ordering={ordering} href={sortHref}>
                    Alias
                  </SortableTableHead>
                  <SortableTableHead field={IdentitySortField.LAST_SEEN_AT} cacheKey={SortTable.IDENTITIES} ordering={ordering} href={sortHref}>
                    Last seen
                  </SortableTableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map(({ id, type: identityType, value, alias, lastSeenAt }) => (
                  <LinkTableRow key={id} href={`/identities/${id}`}>
                    <TableCell>{IDENTITY_TYPE_LABEL[identityType]}</TableCell>
                    <TableCell className="break-all font-mono text-xs text-muted-foreground">{value}</TableCell>
                    <TableCell className="font-medium">
                      <Link href={`/identities/${id}`} className="hover:underline focus-ring rounded-sm">
                        {alias ?? <span className="font-normal text-muted-foreground">Add an alias</span>}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTime(lastSeenAt)}</TableCell>
                  </LinkTableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <PaginationBar page={params.page} total={data.total} buildHref={(target) => buildHref('/identities', { page: target > 1 ? target : undefined, type, ordering })} />
        </>
      ) : null}
    </section>
  );
}
