'use client';

import { Skeleton } from '@tomato/ui';
import { ErrorState } from '@/shared/components/error-state';
import { useJiraPlatform } from '../hooks/use-platforms';
import { JiraSettingsForm } from './jira-settings-form';

export function JiraSettingsView() {
  const { data, error } = useJiraPlatform();

  if (error) return <ErrorState error={error} />;
  if (!data) return <Skeleton className="h-96 w-full max-w-2xl" />;

  return (
    <div className="max-w-2xl">
      <JiraSettingsForm key={data.updatedAt ?? 'new'} platform={data} />
    </div>
  );
}
