import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { PageHeader } from '@/shared/components/page-header';
import { ResourceForm } from './resource-form';

export function ResourceCreateView() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader title="Add resource" description="Describes how a job loads its log file.">
        <Breadcrumbs entries={[{ label: 'Resources', href: '/resources' }, { label: 'Add resource' }]} />
      </PageHeader>
      <ResourceForm />
    </div>
  );
}
