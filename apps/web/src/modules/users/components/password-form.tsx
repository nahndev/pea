'use client';

import { ErrorCode } from '@tomato/constants';
import { Button, Input, Label } from '@tomato/ui';
import { useState, type FormEvent } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { FieldError } from '@/shared/components/field-error';
import { getApiError } from '@/shared/lib/api-client';
import { getErrorMessage } from '@/shared/lib/error-messages';
import { useChangePassword } from '../hooks/use-users';
import { PASSWORD_MAX_LENGTH, USER_FIELD_ERRORS } from '../users.constants';
import { changePasswordSchema } from '../users.schemas';

const FIELDS = [
  { name: 'currentPassword', label: 'Current password', autoComplete: 'current-password' },
  { name: 'newPassword', label: 'New password', autoComplete: 'new-password', hint: USER_FIELD_ERRORS.password_too_short },
  { name: 'confirmPassword', label: 'Confirm new password', autoComplete: 'new-password' },
] as const;

export function PasswordForm() {
  const { mutate, isPending, error: requestError, reset } = useChangePassword();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSaved, setIsSaved] = useState(false);
  const isWrongPassword = requestError ? getApiError(requestError).code === ErrorCode.CURRENT_PASSWORD_INVALID : false;
  const errors = isWrongPassword ? { ...fieldErrors, currentPassword: getErrorMessage(ErrorCode.CURRENT_PASSWORD_INVALID) } : fieldErrors;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setIsSaved(false);
    reset();
    const parsed = changePasswordSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!parsed.success) {
      setFieldErrors(Object.fromEntries(parsed.error.issues.map(({ path, message }) => [String(path[0]), USER_FIELD_ERRORS[message] ?? USER_FIELD_ERRORS.invalid])));
      return;
    }
    setFieldErrors({});
    mutate(parsed.data, {
      onSuccess: () => {
        form.reset();
        setIsSaved(true);
      },
    });
  };

  return (
    <form onSubmit={submit} onChange={() => setIsSaved(false)} noValidate className="flex flex-col gap-5 rounded-lg border bg-card p-6 shadow-card">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium">Password</h2>
        <p className="text-sm text-muted-foreground">Changing it signs you out on every other device.</p>
      </div>
      {FIELDS.map(({ name, label, autoComplete, ...field }) => {
        const hint = 'hint' in field ? field.hint : undefined;
        return (
          <div key={name} className="flex flex-col gap-2">
            <Label htmlFor={name}>{label}</Label>
            <Input
              id={name}
              name={name}
              type="password"
              autoComplete={autoComplete}
              maxLength={PASSWORD_MAX_LENGTH}
              aria-invalid={Boolean(errors[name])}
              aria-describedby={hint ? `${name}-hint ${name}-error` : `${name}-error`}
              required
            />
            {hint ? (
              <p id={`${name}-hint`} className="text-xs text-muted-foreground">
                {hint}
              </p>
            ) : null}
            <FieldError id={`${name}-error`} message={errors[name]} />
          </div>
        );
      })}
      {requestError && !isWrongPassword ? <ErrorState error={requestError} title="Unable to change your password" /> : null}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Saving…' : 'Change password'}
        </Button>
        {isSaved ? (
          <span role="status" className="text-xs text-muted-foreground">
            Password changed
          </span>
        ) : null}
      </div>
    </form>
  );
}
