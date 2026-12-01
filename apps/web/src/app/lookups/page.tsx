import { buttonVariants } from '@tomato/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { LookupListView, lookupListParamsSchema } from '@/modules/lookups';
import { PageHeader } from '@/shared/components/page-header';
import { navSectionOf } from '@/shared/lib/navigation';
import { withCachedOrdering } from '@/shared/lib/sort-cache';
import { SortTable } from '@/shared/lib/sort.constants';

export const metadata: Metadata = { title: 'Lookup data' };

interface LookupsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LookupsPage({ searchParams }: LookupsPageProps) {
  const params = lookupListParamsSchema.parse(await withCachedOrdering(SortTable.LOOKUPS, await searchParams));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader eyebrow={navSectionOf('/lookups')} title="Lookup data" description="Names shown for raw values, e.g. a tenant name for its tid." />
        <Link href="/lookups/new" className={buttonVariants()}>
          <PlusIcon aria-hidden />
          Add lookup
        </Link>
      </div>
      <LookupListView params={params} />
    </>
  );
}
