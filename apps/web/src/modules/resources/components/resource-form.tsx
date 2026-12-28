'use client';

import { DEFAULT_LOG_DATE_FORMAT, DEFAULT_LOG_TIME_FORMAT, ResourceType } from '@tomato/constants';
import type { ResourceView } from '@tomato/types';
import { Button, Input, Label } from '@tomato/ui';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { FieldError } from '@/shared/components/field-error';
import { useCreateResource, useUpdateResource } from '../hooks/use-resources';
import { RESOURCE_FIELD_ERRORS } from '../resources.constants';
import { resourceSchema, type ResourceInput } from '../resources.schemas';
import { ResourceTypeSelect } from './resource-type-select';

interface ResourceFormProps {
  resource?: ResourceView;
  /** Prefills a new resource */
  initialValues?: ResourceInput;
}

export function ResourceForm({ resource, initialValues }: ResourceFormProps) {
  const defaults = resource ?? initialValues;
  const router = useRouter();
  const create = useCreateResource();
  const update = useUpdateResource(resource?.id ?? '');
  const { isPending, error: requestError } = resource ? update : create;
  const [type, setType] = useState<ResourceType>(defaults?.type ?? ResourceType.LOCAL_FILE);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSaved, setIsSaved] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaved(false);
    const parsed = resourceSchema.safeParse({ ...Object.fromEntries(new FormData(event.currentTarget)), type });
    if (!parsed.success) {
      setFieldErrors(
        Object.fromEntries(parsed.error.issues.map(({ path, message }) => [String(path[0]), RESOURCE_FIELD_ERRORS[message] ?? RESOURCE_FIELD_ERRORS.invalid])),
      );
      return;
    }
    setFieldErrors({});
    if (resource) update.mutate(parsed.data, { onSuccess: () => setIsSaved(true) });
    else create.mutate(parsed.data, { onSuccess: ({ id }) => router.push(`/resources/${id}`) });
  };

  return (
    <form onSubmit={submit} onChange={() => setIsSaved(false)} noValidate className="flex flex-col gap-5 rounded-lg border bg-card p-6 shadow-card">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" defaultValue={defaults?.name} placeholder="Frontend performance" maxLength={255} aria-invalid={Boolean(fieldErrors.name)} aria-describedby="name-error" required />
        <FieldError id="name-error" message={fieldErrors.name} />
      </div>
      <ResourceTypeSelect
        value={type}
        onChange={(next) => {
          setIsSaved(false);
          setType(next);
        }}
        error={fieldErrors.type}
        disabled={isPending}
      />
      <div className="flex flex-col gap-2">
        <Label htmlFor="filePattern">File pattern</Label>
        <Input
          id="filePattern"
          name="filePattern"
          defaultValue={defaults?.filePattern}
          placeholder="var/log/frontend_performance/prod-{date}.log"
          className="font-mono"
          aria-invalid={Boolean(fieldErrors.filePattern)}
          aria-describedby="filePattern-hint filePattern-error"
          required
        />
        <p id="filePattern-hint" className="text-xs text-muted-foreground">
          Relative to the shared <code>storage/</code> folder, or absolute inside it. <code>{'{date}'}</code> and <code>{'{time}'}</code> are replaced when the job runs, like a Monolog{' '}
          <code>rotating_file</code> handler.
        </p>
        <FieldError id="filePattern-error" message={fieldErrors.filePattern} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="dateFormat">Date format</Label>
          <Input
            id="dateFormat"
            name="dateFormat"
            defaultValue={defaults?.dateFormat ?? DEFAULT_LOG_DATE_FORMAT}
            placeholder={DEFAULT_LOG_DATE_FORMAT}
            className="font-mono"
            aria-invalid={Boolean(fieldErrors.dateFormat)}
            aria-describedby="dateFormat-error"
          />
          <FieldError id="dateFormat-error" message={fieldErrors.dateFormat} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="timeFormat">Time format</Label>
          <Input
            id="timeFormat"
            name="timeFormat"
            defaultValue={defaults?.timeFormat ?? DEFAULT_LOG_TIME_FORMAT}
            placeholder={DEFAULT_LOG_TIME_FORMAT}
            className="font-mono"
            aria-invalid={Boolean(fieldErrors.timeFormat)}
            aria-describedby="timeFormat-error"
          />
          <FieldError id="timeFormat-error" message={fieldErrors.timeFormat} />
        </div>
      </div>
      {requestError ? <ErrorState error={requestError} title="Unable to save resource" /> : null}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Saving…' : resource ? 'Save' : 'Add resource'}
        </Button>
        {resource ? null : (
          <Button type="button" variant="ghost" intent="neutral" onClick={() => router.back()} disabled={isPending}>
            Cancel
          </Button>
        )}
        {isSaved ? (
          <span role="status" className="text-xs text-muted-foreground">
            Saved
          </span>
        ) : null}
      </div>
    </form>
  );
}
