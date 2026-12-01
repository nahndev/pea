'use client';

import { Skeleton } from '@tomato/ui';
import { Breadcrumbs } from '@/shared/components/breadcrumbs';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { identityText } from '@/shared/lib/identities';
import { formatDateTime } from '@/shared/lib/format';
import { IDENTITY_TYPE_LABEL } from '../identities.constants';
import { useIdentity } from '../hooks/use-identities';
import { IdentityAliasForm } from './identity-alias-form';

interface IdentityDetailViewProps {
  identityId: string;
}

export function IdentityDetailView({ identityId }: IdentityDetailViewProps) {
  const { data, error } = useIdentity(identityId);

  if (error) return <ErrorState error={error} />;
  if (!data) return <Skeleton className="h-40 w-full max-w-2xl" />;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader title={identityText(data)} description={`${IDENTITY_TYPE_LABEL[data.type]} seen in the logs.`}>
        <Breadcrumbs entries={[{ label: 'Identities', href: '/identities' }, { label: identityText(data) }]} />
      </PageHeader>
      <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 rounded-lg border bg-card p-5 text-sm shadow-card">
        <dt className="text-muted-foreground">Type</dt>
        <dd>
          {IDENTITY_TYPE_LABEL[data.type]} <span className="font-mono text-xs text-muted-foreground">{data.type}</span>
        </dd>
        <dt className="text-muted-foreground">Value</dt>
        <dd className="break-all font-mono text-xs">{data.value}</dd>
        <dt className="text-muted-foreground">First seen</dt>
        <dd className="text-muted-foreground">{formatDateTime(data.firstSeenAt)}</dd>
        <dt className="text-muted-foreground">Last seen</dt>
        <dd className="text-muted-foreground">{formatDateTime(data.lastSeenAt)}</dd>
      </dl>
      <IdentityAliasForm key={data.alias ?? ''} identity={data} />
    </div>
  );
}
