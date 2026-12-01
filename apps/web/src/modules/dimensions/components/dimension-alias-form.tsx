'use client';

import { MAX_DIMENSION_ALIAS_LENGTH } from '@tomato/constants';
import type { DimensionView } from '@tomato/types';
import { Button, Input, Label } from '@tomato/ui';
import { useState, type FormEvent } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { FieldError } from '@/shared/components/field-error';
import { DIMENSION_FIELD_ERRORS } from '../dimensions.constants';
import { dimensionAliasSchema } from '../dimensions.schemas';
import { useUpdateDimensionAlias } from '../hooks/use-dimensions';

interface DimensionAliasFormProps {
  dimension: DimensionView;
}

export function DimensionAliasForm({ dimension }: DimensionAliasFormProps) {
  const { mutate, isPending, error } = useUpdateDimensionAlias(dimension.id);
  const [fieldError, setFieldError] = useState<string>();
  const [isSaved, setIsSaved] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaved(false);
    const parsed = dimensionAliasSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setFieldError(DIMENSION_FIELD_ERRORS[parsed.error.issues[0]?.message ?? ''] ?? DIMENSION_FIELD_ERRORS.invalid);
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
          defaultValue={dimension.alias ?? ''}
          placeholder="Acme"
          maxLength={MAX_DIMENSION_ALIAS_LENGTH}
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
