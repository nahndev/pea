'use client';

import { Skeleton } from '@tomato/ui';
import { type JobHistoryListParams, JobHistories, RunJobButton, jobHistorySearchParams } from '@/modules/job-histories';
import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { buildHref } from '@/shared/lib/pagination';
import { useJob } from '../hooks/use-jobs';
import { canRunManually } from '../job-triggers';
import { JobDeleteSection } from './job-delete-section';
import { JobForm } from './job-form';

interface JobDetailViewProps {
  jobId: string;
  historyParams: JobHistoryListParams;
}

export function JobDetailView({ jobId, historyParams }: JobDetailViewProps) {
  const { data, error } = useJob(jobId);

  if (error) return <ErrorState error={error} />;
  if (!data) return <Skeleton className="h-40 w-full max-w-3xl" />;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader title={data.name} description="Changes apply from the next run.">
          <Breadcrumbs entries={[{ label: 'Jobs', href: '/jobs' }, { label: data.name }]} />
        </PageHeader>
        {canRunManually(data) ? <RunJobButton jobId={jobId} /> : null}
      </div>
      <JobForm key={data.updatedAt} job={data} />
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">Runs</h2>
        <JobHistories params={historyParams} hrefOf={(next) => buildHref(`/jobs/${jobId}`, jobHistorySearchParams(next))} jobId={jobId} />
      </section>
      <JobDeleteSection job={data} />
    </div>
  );
}
