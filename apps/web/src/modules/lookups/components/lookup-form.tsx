'use client';

import { MAX_LOOKUP_DISPLAY_LENGTH, MAX_LOOKUP_KEY_LENGTH, MAX_LOOKUP_VALUE_LENGTH } from '@tomato/constants';
import type { LookupView } from '@tomato/types';
import { Button, Input, Label } from '@tomato/ui';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { FieldError } from '@/shared/components/field-error';
import { useCreateLookup, useUpdateLookup } from '../hooks/use-lookups';
import { LOOKUP_FIELD_ERRORS } from '../lookups.constants';
import { lookupSchema } from '../lookups.schemas';

interface LookupFormProps {
  lookup?: LookupView;
}

export function LookupForm({ lookup }: LookupFormProps) {
  const router = useRouter();
  const create = useCreateLookup();
  const update = useUpdateLookup(lookup?.id ?? '');
  const { isPending, error: requestError } = lookup ? update : create;
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSaved, setIsSaved] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaved(false);
    const parsed = lookupSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setFieldErrors(Object.fromEntries(parsed.error.issues.map(({ path, message }) => [String(path[0]), LOOKUP_FIELD_ERRORS[message] ?? LOOKUP_FIELD_ERRORS.invalid])));
      return;
    }
    setFieldErrors({});
    if (lookup) update.mutate(parsed.data, { onSuccess: () => setIsSaved(true) });
    else create.mutate(parsed.data, { onSuccess: ({ id }) => router.push(`/lookups/${id}`) });
  };

  return (
    <form onSubmit={submit} onChange={() => setIsSaved(false)} noValidate className="flex flex-col gap-5 rounded-lg border bg-card p-6 shadow-card">
      <div className="flex flex-col gap-2">
        <Label htmlFor="key">Key</Label>
        <Input
          id="key"
          name="key"
          defaultValue={lookup?.key}
          placeholder="tid"
          className="font-mono"
          maxLength={MAX_LOOKUP_KEY_LENGTH}
          aria-invalid={Boolean(fieldErrors.key)}
          aria-describedby="key-hint key-error"
          required
        />
        <p id="key-hint" className="text-xs text-muted-foreground">
          What the value is, e.g. <code>tid</code> for a tenant id.
        </p>
        <FieldError id="key-error" message={fieldErrors.key} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="value">Value</Label>
        <Input
          id="value"
          name="value"
          defaultValue={lookup?.value}
          placeholder="33c1bde5-2fab-4c17-9689-8556bf4058e7"
          className="font-mono"
          maxLength={MAX_LOOKUP_VALUE_LENGTH}
          aria-invalid={Boolean(fieldErrors.value)}
          aria-describedby="value-error"
          required
        />
        <FieldError id="value-error" message={fieldErrors.value} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="display">Display</Label>
        <Input
          id="display"
          name="display"
          defaultValue={lookup?.display}
          placeholder="Acme"
          maxLength={MAX_LOOKUP_DISPLAY_LENGTH}
          aria-invalid={Boolean(fieldErrors.display)}
          aria-describedby="display-hint display-error"
          required
        />
        <p id="display-hint" className="text-xs text-muted-foreground">
          Shown instead of the value.
        </p>
        <FieldError id="display-error" message={fieldErrors.display} />
      </div>
      {requestError ? <ErrorState error={requestError} title="Unable to save lookup" /> : null}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Saving…' : lookup ? 'Save' : 'Add lookup'}
        </Button>
        {lookup ? null : (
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
