'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@tomato/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { useDeleteAnalysis } from '../hooks/use-analyses';

interface DeleteAnalysisDialogProps {
  analysisId: string;
  title: string;
  repoHref: string;
}

export function DeleteAnalysisDialog({ analysisId, title, repoHref }: DeleteAnalysisDialogProps) {
  const router = useRouter();
  const { mutate, isPending, error, reset } = useDeleteAnalysis(analysisId);
  const [isOpen, setIsOpen] = useState(false);

  const changeOpen = (isNextOpen: boolean) => {
    if (isPending) return;
    if (!isNextOpen) reset();
    setIsOpen(isNextOpen);
  };

  return (
    <Dialog open={isOpen} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button variant="outlined" intent="danger" size="sm">
          Delete
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete analysis</DialogTitle>
          <DialogDescription>
            Deletes <span className="font-medium text-foreground">{title}</span> with all its results, issues, metrics and uploaded log.
            This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {error ? <ErrorState error={error} title="Unable to delete analysis" /> : null}
        <DialogFooter>
          <Button type="button" variant="ghost" intent="neutral" onClick={() => changeOpen(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button type="button" intent="danger" onClick={() => mutate(undefined, { onSuccess: () => router.push(repoHref) })} disabled={isPending}>
            {isPending ? 'Deleting…' : 'Delete analysis'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
