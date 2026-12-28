'use client';

import { Skeleton } from '@tomato/ui';
import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { useResource } from '../hooks/use-resources';
import { toResourceCopy } from '../resources.schemas';
import { ResourceForm } from './resource-form';

interface ResourceDuplicateViewProps {
  resourceId: string;
}

export function ResourceDuplicateView({ resourceId }: ResourceDuplicateViewProps) {
  const { data, error } = useResource(resourceId);

  if (error) return <ErrorState error={error} />;
  if (!data) return <Skeleton className="h-40 w-full" />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Duplicate resource" description={`Starts from the settings of ${data.name}. Jobs using it are not copied.`}>
        <Breadcrumbs entries={[{ label: 'Resources', href: '/resources' }, { label: data.name, href: `/resources/${resourceId}` }, { label: 'Duplicate' }]} />
      </PageHeader>
      <ResourceForm key={resourceId} initialValues={toResourceCopy(data)} />
    </div>
  );
}
