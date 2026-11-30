import { buttonVariants } from '@tomato/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PlusIcon } from 'lucide-react';
import { jobHistoryListParamsSchema, jobHistorySearchParams } from '@/modules/job-histories';
import { JobListView, JobRunsSection, jobListParamsSchema } from '@/modules/jobs';
import { PageHeader } from '@/shared/components/page-header';
import { navSectionOf } from '@/shared/lib/navigation';
import { withCachedOrdering } from '@/shared/lib/sort-cache';
import { SortTable } from '@/shared/lib/sort.constants';

export const metadata: Metadata = { title: 'Jobs' };

interface JobsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function JobsPage({ searchParams }: JobsPageProps) {
  const search = await searchParams;
  const params = jobListParamsSchema.parse(await withCachedOrdering(SortTable.JOBS, search));
  const historyParams = jobHistoryListParamsSchema.parse(search);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader eyebrow={navSectionOf('/jobs')} title="Jobs" description="Jobs run their analyses on a schedule; their runs are listed below." />
        <Link href="/jobs/new" className={buttonVariants()}>
          <PlusIcon aria-hidden />
          Add job
        </Link>
      </div>
      <JobListView params={params} extraParams={jobHistorySearchParams(historyParams)} />
      <JobRunsSection params={historyParams} ordering={params.ordering} />
    </>
  );
}
