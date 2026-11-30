'use client';

import { Skeleton } from '@tomato/ui';
import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { useJob } from '../hooks/use-jobs';
import { JobDeleteSection } from './job-delete-section';
import { JobForm } from './job-form';

interface JobDetailViewProps {
  jobId: string;
}

export function JobDetailView({ jobId }: JobDetailViewProps) {
  const { data, error } = useJob(jobId);

  if (error) return <ErrorState error={error} />;
  if (!data) return <Skeleton className="h-40 w-full max-w-3xl" />;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title={data.name} description="Changes apply from the next run.">
        <Breadcrumbs entries={[{ label: 'Jobs', href: '/jobs' }, { label: data.name }]} />
      </PageHeader>
      <JobForm key={data.updatedAt} job={data} />
      <JobDeleteSection job={data} />
    </div>
  );
}
