'use client';

import type { LogSourceView } from '@tomato/types';
import { Button } from '@tomato/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { useDeleteLogSource } from '../hooks/use-log-sources';

interface LogSourceDeleteSectionProps {
  logSource: LogSourceView;
}

export function LogSourceDeleteSection({ logSource }: LogSourceDeleteSectionProps) {
  const router = useRouter();
  const { mutate, isPending, error } = useDeleteLogSource(logSource.id);
  const [isConfirming, setIsConfirming] = useState(false);
  const isInUse = logSource.jobCount > 0;

  return (
    <section className="flex flex-col gap-3 rounded-lg border bg-card p-5 shadow-card">
      <h2 className="text-sm font-medium">Delete log source</h2>
      <p className="text-sm text-muted-foreground">
        {isInUse ? 'Remove it from the jobs using it first.' : 'Removes the log source. This cannot be undone.'}
      </p>
      {error ? <ErrorState error={error} title="Unable to delete log source" /> : null}
      <div className="flex gap-3">
        {isConfirming ? (
          <>
            <Button intent="danger" size="sm" onClick={() => mutate(undefined, { onSuccess: () => router.push('/log-sources') })} disabled={isPending}>
              {isPending ? 'Deleting…' : `Delete ${logSource.name}`}
            </Button>
            <Button variant="ghost" intent="neutral" size="sm" onClick={() => setIsConfirming(false)} disabled={isPending}>
              Cancel
            </Button>
          </>
        ) : (
          <Button variant="outlined" intent="danger" size="sm" onClick={() => setIsConfirming(true)} disabled={isInUse}>
            Delete
          </Button>
        )}
      </div>
    </section>
  );
}
