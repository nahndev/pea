import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { PageHeader } from '@/shared/components/page-header';
import { LogSourceForm } from './log-source-form';

export function LogSourceCreateView() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader title="Add log source" description="Describes how a job loads its log file.">
        <Breadcrumbs entries={[{ label: 'Log sources', href: '/log-sources' }, { label: 'Add log source' }]} />
      </PageHeader>
      <LogSourceForm />
    </div>
  );
}
