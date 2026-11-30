import { buttonVariants } from '@tomato/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { LogSourceListView, logSourceListParamsSchema } from '@/modules/log-sources';
import { PageHeader } from '@/shared/components/page-header';
import { navSectionOf } from '@/shared/lib/navigation';
import { withCachedOrdering } from '@/shared/lib/sort-cache';
import { SortTable } from '@/shared/lib/sort.constants';

export const metadata: Metadata = { title: 'Log sources' };

interface LogSourcesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LogSourcesPage({ searchParams }: LogSourcesPageProps) {
  const params = logSourceListParamsSchema.parse(await withCachedOrdering(SortTable.LOG_SOURCES, await searchParams));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader eyebrow={navSectionOf('/log-sources')} title="Log sources" description="Log sources tell jobs how to load their log files. Only local files on the API server for now." />
        <Link href="/log-sources/new" className={buttonVariants()}>
          <PlusIcon aria-hidden />
          Add log source
        </Link>
      </div>
      <LogSourceListView params={params} />
    </>
  );
}
