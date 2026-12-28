'use client';

import type { Repo } from '@tomato/types';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
} from '@tomato/ui';
import { useState, type FormEvent } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { useUpdateRepo } from '../hooks/use-repos';
import { REPO_FIELD_ERRORS } from '../repos.constants';
import { createRepoSchema } from '../repos.schemas';

interface EditRepoDialogProps {
  repo: Repo;
}

export function EditRepoDialog({ repo }: EditRepoDialogProps) {
  const { mutate, isPending, error: requestError, reset } = useUpdateRepo(repo.id);
  const [isOpen, setIsOpen] = useState(false);
  const [nameError, setNameError] = useState<string>();

  const changeOpen = (isNextOpen: boolean) => {
    if (isPending) return;
    if (!isNextOpen) {
      reset();
      setNameError(undefined);
    }
    setIsOpen(isNextOpen);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = createRepoSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setNameError(REPO_FIELD_ERRORS[parsed.error.issues[0]?.message ?? ''] ?? REPO_FIELD_ERRORS.required);
      return;
    }
    setNameError(undefined);
    if (parsed.data.name === repo.name) {
      changeOpen(false);
      return;
    }
    mutate(parsed.data, { onSuccess: () => setIsOpen(false) });
  };

  return (
    <Dialog open={isOpen} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button variant="outlined" size="sm">
          Edit name
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Edit repository name</DialogTitle>
            <DialogDescription>The page address stays the same, so existing links keep working.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="repo-name">Repository name</Label>
            <Input
              id="repo-name"
              name="name"
              defaultValue={repo.name}
              maxLength={255}
              aria-invalid={Boolean(nameError)}
              aria-describedby="repo-name-error"
              required
            />
            <p id="repo-name-error" role={nameError ? 'alert' : undefined} className="text-xs text-danger empty:hidden">
              {nameError}
            </p>
          </div>
          {requestError ? <ErrorState error={requestError} title="Unable to edit repository" /> : null}
          <DialogFooter>
            <Button type="button" variant="ghost" intent="neutral" onClick={() => changeOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
