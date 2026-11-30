'use client';

import type { CurrentUser } from '@tomato/types';
import { Button, Input, Label } from '@tomato/ui';
import { useState, type FormEvent } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { FieldError } from '@/shared/components/field-error';
import { useUpdateProfile } from '../hooks/use-users';
import { USER_FIELD_ERRORS, USERNAME_MAX_LENGTH } from '../users.constants';
import { profileSchema } from '../users.schemas';

interface ProfileFormProps {
  user: CurrentUser;
}

export function ProfileForm({ user }: ProfileFormProps) {
  const { mutate, isPending, error: requestError } = useUpdateProfile();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSaved, setIsSaved] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaved(false);
    const parsed = profileSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setFieldErrors(Object.fromEntries(parsed.error.issues.map(({ path, message }) => [String(path[0]), USER_FIELD_ERRORS[message] ?? USER_FIELD_ERRORS.invalid])));
      return;
    }
    setFieldErrors({});
    mutate(parsed.data, { onSuccess: () => setIsSaved(true) });
  };

  return (
    <form onSubmit={submit} onChange={() => setIsSaved(false)} noValidate className="flex flex-col gap-5 rounded-lg border bg-card p-6 shadow-card">
      <h2 className="text-sm font-medium">Information</h2>
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" defaultValue={user.name} autoComplete="name" maxLength={255} aria-invalid={Boolean(fieldErrors.name)} aria-describedby="name-error" required />
        <FieldError id="name-error" message={fieldErrors.name} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          name="username"
          defaultValue={user.username}
          autoComplete="username"
          maxLength={USERNAME_MAX_LENGTH}
          aria-invalid={Boolean(fieldErrors.username)}
          aria-describedby="username-hint username-error"
          required
        />
        <p id="username-hint" className="text-xs text-muted-foreground">
          Used to sign in. Lowercase letters, digits, dots, dashes or underscores.
        </p>
        <FieldError id="username-error" message={fieldErrors.username} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="group">Group</Label>
        <Input id="group" value={user.group.name} aria-describedby="group-hint" disabled readOnly />
        <p id="group-hint" className="text-xs text-muted-foreground">
          Only an administrator can change your group.
        </p>
      </div>
      {requestError ? <ErrorState error={requestError} title="Unable to save your information" /> : null}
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
