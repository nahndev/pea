'use client';

import { Skeleton } from '@tomato/ui';
import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { useLookup } from '../hooks/use-lookups';
import { LookupDeleteSection } from './lookup-delete-section';
import { LookupForm } from './lookup-form';

interface LookupDetailViewProps {
  lookupId: string;
}

export function LookupDetailView({ lookupId }: LookupDetailViewProps) {
  const { data, error } = useLookup(lookupId);

  if (error) return <ErrorState error={error} />;
  if (!data) return <Skeleton className="h-40 w-full max-w-2xl" />;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader title={data.display} description={`${data.type} · ${data.value}`}>
        <Breadcrumbs entries={[{ label: 'Lookup data', href: '/lookups' }, { label: data.display }]} />
      </PageHeader>
      <LookupForm key={data.updatedAt} lookup={data} />
      <LookupDeleteSection lookup={data} />
    </div>
  );
}
