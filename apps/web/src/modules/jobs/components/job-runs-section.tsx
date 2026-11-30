'use client';

import { type JobHistoryListParams, JobHistories, JobHistoryFilters, jobHistorySearchParams } from '@/modules/job-histories';
import { buildHref } from '@/shared/lib/pagination';
import { useJobs } from '../hooks/use-jobs';

interface JobRunsSectionProps {
  params: JobHistoryListParams;
  /** Ordering of the jobs list, kept in the links */
  ordering?: string;
}

/** Runs of every job, under the jobs list */
export function JobRunsSection({ params, ordering }: JobRunsSectionProps) {
  const { data: jobs } = useJobs();
  const hrefOf = (next: JobHistoryListParams) => buildHref('/jobs', { ordering, ...jobHistorySearchParams(next) });

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold tracking-tight">Runs</h2>
      <JobHistoryFilters params={params} hrefOf={hrefOf} jobs={jobs ?? []} />
      <JobHistories params={params} hrefOf={hrefOf} />
    </section>
  );
}
