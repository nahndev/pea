'use client';

import { Permission } from '@tomato/constants';
import { Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Skeleton } from '@tomato/ui';
import Link from 'next/link';
import { RequirePermission } from '@/modules/auth';
import { ErrorState } from '@/shared/components/error-state';
import { FieldError } from '@/shared/components/field-error';
import { useLogSources } from '../hooks/use-log-sources';

interface LogSourceSelectProps {
  id: string;
  value: string;
  onChange: (logSourceId: string) => void;
  error?: string;
  disabled?: boolean;
}

export function LogSourceSelect({ id, value, onChange, error, disabled }: LogSourceSelectProps) {
  const { data, error: requestError } = useLogSources();

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>Log source</Label>
      {requestError ? <ErrorState error={requestError} /> : null}
      {!data && !requestError ? <Skeleton className="h-9 w-full" /> : null}
      {data?.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No log source yet.{' '}
          <RequirePermission permission={Permission.MANAGER_LOG_SOURCE} fallback="Ask an administrator to add one.">
            <Link href="/log-sources/new" className="text-foreground underline focus-ring rounded-sm">
              Add a log source
            </Link>{' '}
            first.
          </RequirePermission>
        </p>
      ) : null}
      {data && data.length > 0 ? (
        <Select value={value} onValueChange={onChange} disabled={disabled}>
          <SelectTrigger id={id} className="w-full" aria-invalid={Boolean(error)} aria-describedby={`${id}-error`}>
            <SelectValue placeholder="Select a log source" />
          </SelectTrigger>
          <SelectContent>
            {data.map((logSource) => (
              <SelectItem key={logSource.id} value={logSource.id}>
                {logSource.name}
                <span className="font-mono text-xs text-muted-foreground">{logSource.filePattern}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
