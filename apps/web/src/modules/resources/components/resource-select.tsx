'use client';

import { Permission } from '@tomato/constants';
import { Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Skeleton } from '@tomato/ui';
import Link from 'next/link';
import { RequirePermission } from '@/modules/auth';
import { ErrorState } from '@/shared/components/error-state';
import { FieldError } from '@/shared/components/field-error';
import { useResources } from '../hooks/use-resources';

interface ResourceSelectProps {
  id: string;
  value: string;
  onChange: (resourceId: string) => void;
  error?: string;
  disabled?: boolean;
}

export function ResourceSelect({ id, value, onChange, error, disabled }: ResourceSelectProps) {
  const { data, error: requestError } = useResources();

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>Resource</Label>
      {requestError ? <ErrorState error={requestError} /> : null}
      {!data && !requestError ? <Skeleton className="h-9 w-full" /> : null}
      {data?.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No resource yet.{' '}
          <RequirePermission permission={Permission.MANAGER_RESOURCE} fallback="Ask an administrator to add one.">
            <Link href="/resources/new" className="text-foreground underline focus-ring rounded-sm">
              Add a resource
            </Link>{' '}
            first.
          </RequirePermission>
        </p>
      ) : null}
      {data && data.length > 0 ? (
        <Select value={value} onValueChange={onChange} disabled={disabled}>
          <SelectTrigger id={id} className="w-full" aria-invalid={Boolean(error)} aria-describedby={`${id}-error`}>
            <SelectValue placeholder="Select a resource" />
          </SelectTrigger>
          <SelectContent>
            {data.map((resource) => (
              <SelectItem key={resource.id} value={resource.id}>
                {resource.name}
                <span className="font-mono text-xs text-muted-foreground">{resource.filePattern}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
