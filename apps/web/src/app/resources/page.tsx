import { buttonVariants } from '@tomato/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { ResourceListView, resourceListParamsSchema } from '@/modules/resources';
import { PageHeader } from '@/shared/components/page-header';
import { navSectionOf } from '@/shared/lib/navigation';
import { withCachedOrdering } from '@/shared/lib/sort-cache';
import { SortTable } from '@/shared/lib/sort.constants';

export const metadata: Metadata = { title: 'Resources' };

interface ResourcesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ResourcesPage({ searchParams }: ResourcesPageProps) {
  const params = resourceListParamsSchema.parse(await withCachedOrdering(SortTable.RESOURCES, await searchParams));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader eyebrow={navSectionOf('/resources')} title="Resources" description="Resources tell jobs how to load their log files. Only local files on the API server for now." />
        <Link href="/resources/new" className={buttonVariants()}>
          <PlusIcon aria-hidden />
          Add resource
        </Link>
      </div>
      <ResourceListView params={params} />
    </>
  );
}
