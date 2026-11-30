'use client';

import { DEFAULT_LOG_DATE_FORMAT, DEFAULT_LOG_TIME_FORMAT, LogSourceType } from '@tomato/constants';
import type { LogSourceView } from '@tomato/types';
import { Button, Input, Label } from '@tomato/ui';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { FieldError } from '@/shared/components/field-error';
import { useCreateLogSource, useUpdateLogSource } from '../hooks/use-log-sources';
import { LOG_SOURCE_FIELD_ERRORS } from '../log-sources.constants';
import { logSourceSchema } from '../log-sources.schemas';
import { LogSourceTypeSelect } from './log-source-type-select';

interface LogSourceFormProps {
  logSource?: LogSourceView;
}

export function LogSourceForm({ logSource }: LogSourceFormProps) {
  const router = useRouter();
  const create = useCreateLogSource();
  const update = useUpdateLogSource(logSource?.id ?? '');
  const { isPending, error: requestError } = logSource ? update : create;
  const [type, setType] = useState<LogSourceType>(logSource?.type ?? LogSourceType.LOCAL_FILE);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSaved, setIsSaved] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaved(false);
    const parsed = logSourceSchema.safeParse({ ...Object.fromEntries(new FormData(event.currentTarget)), type });
    if (!parsed.success) {
      setFieldErrors(
        Object.fromEntries(parsed.error.issues.map(({ path, message }) => [String(path[0]), LOG_SOURCE_FIELD_ERRORS[message] ?? LOG_SOURCE_FIELD_ERRORS.invalid])),
      );
      return;
    }
    setFieldErrors({});
    if (logSource) update.mutate(parsed.data, { onSuccess: () => setIsSaved(true) });
    else create.mutate(parsed.data, { onSuccess: ({ id }) => router.push(`/log-sources/${id}`) });
  };

  return (
    <form onSubmit={submit} onChange={() => setIsSaved(false)} noValidate className="flex flex-col gap-5 rounded-lg border bg-card p-6 shadow-card">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" defaultValue={logSource?.name} placeholder="Frontend performance" maxLength={255} aria-invalid={Boolean(fieldErrors.name)} aria-describedby="name-error" required />
        <FieldError id="name-error" message={fieldErrors.name} />
      </div>
      <LogSourceTypeSelect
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
          defaultValue={logSource?.filePattern}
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
            defaultValue={logSource?.dateFormat ?? DEFAULT_LOG_DATE_FORMAT}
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
            defaultValue={logSource?.timeFormat ?? DEFAULT_LOG_TIME_FORMAT}
            placeholder={DEFAULT_LOG_TIME_FORMAT}
            className="font-mono"
            aria-invalid={Boolean(fieldErrors.timeFormat)}
            aria-describedby="timeFormat-error"
          />
          <FieldError id="timeFormat-error" message={fieldErrors.timeFormat} />
        </div>
      </div>
      {requestError ? <ErrorState error={requestError} title="Unable to save log source" /> : null}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Saving…' : logSource ? 'Save' : 'Add log source'}
        </Button>
        {logSource ? null : (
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
