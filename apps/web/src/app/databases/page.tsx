import { buttonVariants } from '@tomato/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { DatabaseListView, databaseListParamsSchema } from '@/modules/databases';
import { PageHeader } from '@/shared/components/page-header';
import { navSectionOf } from '@/shared/lib/navigation';
import { withCachedOrdering } from '@/shared/lib/sort-cache';
import { SortTable } from '@/shared/lib/sort.constants';

export const metadata: Metadata = { title: 'Databases' };

interface DatabasesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function DatabasesPage({ searchParams }: DatabasesPageProps) {
  const params = databaseListParamsSchema.parse(await withCachedOrdering(SortTable.DATABASES, await searchParams));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader eyebrow={navSectionOf('/databases')} title="Databases" description="Saved PostgreSQL connections picked by database analyses. Open a database to edit it." />
        <Link href="/databases/new" className={buttonVariants()}>
          <PlusIcon aria-hidden />
          Add database
        </Link>
      </div>
      <DatabaseListView params={params} />
    </>
  );
}
