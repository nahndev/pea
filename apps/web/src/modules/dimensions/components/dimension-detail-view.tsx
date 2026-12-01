'use client';

import { Skeleton } from '@tomato/ui';
import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { dimensionText } from '@/shared/lib/dimensions';
import { formatDateTime } from '@/shared/lib/format';
import { DIMENSION_TYPE_LABEL } from '../dimensions.constants';
import { useDimension } from '../hooks/use-dimensions';
import { DimensionAliasForm } from './dimension-alias-form';

interface DimensionDetailViewProps {
  dimensionId: string;
}

export function DimensionDetailView({ dimensionId }: DimensionDetailViewProps) {
  const { data, error } = useDimension(dimensionId);

  if (error) return <ErrorState error={error} />;
  if (!data) return <Skeleton className="h-40 w-full max-w-2xl" />;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader title={dimensionText(data)} description={`${DIMENSION_TYPE_LABEL[data.type]} seen in the logs.`}>
        <Breadcrumbs entries={[{ label: 'Dimensions', href: '/dimensions' }, { label: dimensionText(data) }]} />
      </PageHeader>
      <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 rounded-lg border bg-card p-5 text-sm shadow-card">
        <dt className="text-muted-foreground">Type</dt>
        <dd>
          {DIMENSION_TYPE_LABEL[data.type]} <span className="font-mono text-xs text-muted-foreground">{data.type}</span>
        </dd>
        <dt className="text-muted-foreground">Value</dt>
        <dd className="break-all font-mono text-xs">{data.value}</dd>
        <dt className="text-muted-foreground">First seen</dt>
        <dd className="text-muted-foreground">{formatDateTime(data.firstSeenAt)}</dd>
        <dt className="text-muted-foreground">Last seen</dt>
        <dd className="text-muted-foreground">{formatDateTime(data.lastSeenAt)}</dd>
      </dl>
      <DimensionAliasForm key={data.alias ?? ''} dimension={data} />
    </div>
  );
}
