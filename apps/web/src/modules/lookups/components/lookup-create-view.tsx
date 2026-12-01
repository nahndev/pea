import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { PageHeader } from '@/shared/components/page-header';
import { LookupForm } from './lookup-form';

export function LookupCreateView() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader title="Add lookup" description="Gives a raw value a name people recognize.">
        <Breadcrumbs entries={[{ label: 'Lookup data', href: '/lookups' }, { label: 'Add lookup' }]} />
      </PageHeader>
      <LookupForm />
    </div>
  );
}
