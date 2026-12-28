'use client';

import { buttonVariants, Skeleton } from '@tomato/ui';
import { CopyIcon } from 'lucide-react';
import Link from 'next/link';
import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { buildHref } from '@/shared/lib/pagination';
import { useResource } from '../hooks/use-resources';
import { ResourceDeleteSection } from './resource-delete-section';
import { ResourceForm } from './resource-form';

interface ResourceDetailViewProps {
  resourceId: string;
}

export function ResourceDetailView({ resourceId }: ResourceDetailViewProps) {
  const { data, error } = useResource(resourceId);

  if (error) return <ErrorState error={error} />;
  if (!data) return <Skeleton className="h-40 w-full" />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader title={data.name} description="Changes apply to every job using this resource.">
          <Breadcrumbs entries={[{ label: 'Resources', href: '/resources' }, { label: data.name }]} />
        </PageHeader>
        <Link href={buildHref('/resources/new', { from: resourceId })} className={buttonVariants({ variant: 'outlined', intent: 'neutral' })}>
          <CopyIcon aria-hidden />
          Duplicate
        </Link>
      </div>
      <ResourceForm key={data.updatedAt} resource={data} />
      <ResourceDeleteSection resource={data} />
    </div>
  );
}
