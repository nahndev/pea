'use client';

import { MAX_IDENTITY_ALIAS_LENGTH } from '@tomato/constants';
import type { IdentityView } from '@tomato/types';
import { Button, Input, Label } from '@tomato/ui';
import { useState, type FormEvent } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { FieldError } from '@/shared/components/field-error';
import { IDENTITY_FIELD_ERRORS } from '../identities.constants';
import { identityAliasSchema } from '../identities.schemas';
import { useUpdateIdentityAlias } from '../hooks/use-identities';

interface IdentityAliasFormProps {
  identity: IdentityView;
}

export function IdentityAliasForm({ identity }: IdentityAliasFormProps) {
  const { mutate, isPending, error } = useUpdateIdentityAlias(identity.id);
  const [fieldError, setFieldError] = useState<string>();
  const [isSaved, setIsSaved] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaved(false);
    const parsed = identityAliasSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setFieldError(IDENTITY_FIELD_ERRORS[parsed.error.issues[0]?.message ?? ''] ?? IDENTITY_FIELD_ERRORS.invalid);
      return;
    }
    setFieldError(undefined);
    mutate(parsed.data, { onSuccess: () => setIsSaved(true) });
  };

  return (
    <form onSubmit={submit} onChange={() => setIsSaved(false)} noValidate className="flex flex-col gap-5 rounded-lg border bg-card p-6 shadow-card">
      <div className="flex flex-col gap-2">
        <Label htmlFor="alias">Alias</Label>
        <Input
          id="alias"
          name="alias"
          defaultValue={identity.alias ?? ''}
          placeholder="Acme"
          maxLength={MAX_IDENTITY_ALIAS_LENGTH}
          aria-invalid={Boolean(fieldError)}
          aria-describedby="alias-hint alias-error"
        />
        <p id="alias-hint" className="text-xs text-muted-foreground">
          Shown instead of the id in issues, metrics and titles. Leave empty to show the id.
        </p>
        <FieldError id="alias-error" message={fieldError} />
      </div>
      {error ? <ErrorState error={error} title="Unable to save the alias" /> : null}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Saving…' : 'Save'}
        </Button>
        {isSaved ? (
          <span role="status" className="text-xs text-muted-foreground">
            Saved
          </span>
        ) : null}
      </div>
    </form>
  );
}
