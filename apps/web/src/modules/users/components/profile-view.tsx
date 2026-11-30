'use client';

import { Skeleton } from '@tomato/ui';
import { useCurrentUser } from '@/modules/auth';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { PasswordForm } from './password-form';
import { ProfileForm } from './profile-form';

export function ProfileView() {
  const { data, error } = useCurrentUser();

  if (error) return <ErrorState error={error} />;
  if (!data) return <Skeleton className="h-40 w-full max-w-2xl" />;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader title="My account" description={`${data.username} · ${data.group.name}`} />
      <ProfileForm key={`${data.name}:${data.username}`} user={data} />
      <PasswordForm />
    </div>
  );
}
