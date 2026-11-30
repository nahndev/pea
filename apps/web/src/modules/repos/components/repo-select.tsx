'use client';

import { Permission } from '@tomato/constants';
import { Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Skeleton } from '@tomato/ui';
import Link from 'next/link';
import { RequirePermission } from '@/modules/auth';
import { ErrorState } from '@/shared/components/error-state';
import { FieldError } from '@/shared/components/field-error';
import { useRepoOptions } from '../hooks/use-repos';

interface RepoSelectProps {
  id: string;
  value: string;
  onChange: (repoId: string) => void;
  error?: string;
  disabled?: boolean;
}

export function RepoSelect({ id, value, onChange, error, disabled }: RepoSelectProps) {
  const { data, error: requestError } = useRepoOptions();

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>Repository</Label>
      {requestError ? <ErrorState error={requestError} /> : null}
      {!data && !requestError ? <Skeleton className="h-9 w-full" /> : null}
      {data?.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No repository yet.{' '}
          <RequirePermission permission={Permission.REPO_ANALYSIS} fallback="Ask an administrator to add one.">
            <Link href="/repos" className="text-foreground underline focus-ring rounded-sm">
              Add a repository
            </Link>{' '}
            first.
          </RequirePermission>
        </p>
      ) : null}
      {data && data.items.length > 0 ? (
        <Select value={value} onValueChange={onChange} disabled={disabled}>
          <SelectTrigger id={id} className="w-full" aria-invalid={Boolean(error)} aria-describedby={`${id}-error`}>
            <SelectValue placeholder="Select a repository" />
          </SelectTrigger>
          <SelectContent>
            {data.items.map((repo) => (
              <SelectItem key={repo.id} value={repo.id}>
                {repo.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
