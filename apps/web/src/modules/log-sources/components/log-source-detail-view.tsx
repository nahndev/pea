'use client';

import { Skeleton } from '@tomato/ui';
import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { useLogSource } from '../hooks/use-log-sources';
import { LogSourceDeleteSection } from './log-source-delete-section';
import { LogSourceForm } from './log-source-form';

interface LogSourceDetailViewProps {
  logSourceId: string;
}

export function LogSourceDetailView({ logSourceId }: LogSourceDetailViewProps) {
  const { data, error } = useLogSource(logSourceId);

  if (error) return <ErrorState error={error} />;
  if (!data) return <Skeleton className="h-40 w-full max-w-2xl" />;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader title={data.name} description="Changes apply to every job using this log source.">
        <Breadcrumbs entries={[{ label: 'Log sources', href: '/log-sources' }, { label: data.name }]} />
      </PageHeader>
      <LogSourceForm key={data.updatedAt} logSource={data} />
      <LogSourceDeleteSection logSource={data} />
    </div>
  );
}
