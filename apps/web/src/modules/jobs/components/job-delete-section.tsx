'use client';

import type { JobView } from '@tomato/types';
import { Button } from '@tomato/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { useDeleteJob } from '../hooks/use-jobs';

interface JobDeleteSectionProps {
  job: JobView;
}

export function JobDeleteSection({ job }: JobDeleteSectionProps) {
  const router = useRouter();
  const { mutate, isPending, error } = useDeleteJob(job.id);
  const [isConfirming, setIsConfirming] = useState(false);

  return (
    <section className="flex flex-col gap-3 rounded-lg border bg-card p-5 shadow-card">
      <h2 className="text-sm font-medium">Delete job</h2>
      <p className="text-sm text-muted-foreground">Removes the job, its tasks and its runs. Analyses it already ran are kept.</p>
      {error ? <ErrorState error={error} title="Unable to delete job" /> : null}
      <div className="flex gap-3">
        {isConfirming ? (
          <>
            <Button intent="danger" size="sm" onClick={() => mutate(undefined, { onSuccess: () => router.push('/jobs') })} disabled={isPending}>
              {isPending ? 'Deleting…' : `Delete ${job.name}`}
            </Button>
            <Button variant="ghost" intent="neutral" size="sm" onClick={() => setIsConfirming(false)} disabled={isPending}>
              Cancel
            </Button>
          </>
        ) : (
          <Button variant="outlined" intent="danger" size="sm" onClick={() => setIsConfirming(true)}>
            Delete
          </Button>
        )}
      </div>
    </section>
  );
}
