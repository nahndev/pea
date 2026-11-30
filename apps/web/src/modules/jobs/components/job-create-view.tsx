import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { PageHeader } from '@/shared/components/page-header';
import { JobForm } from './job-form';

export function JobCreateView() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title="Add job" description="Runs its analyses on a schedule, loading each log file from a log source.">
        <Breadcrumbs entries={[{ label: 'Jobs', href: '/jobs' }, { label: 'Add job' }]} />
      </PageHeader>
      <JobForm />
    </div>
  );
}
