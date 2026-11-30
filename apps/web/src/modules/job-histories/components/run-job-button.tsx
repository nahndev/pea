'use client';

import { Button } from '@tomato/ui';
import { PlayIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ErrorState } from '@/shared/components/error-state';
import { useStartJobHistory } from '../hooks/use-job-histories';

interface RunJobButtonProps {
  jobId: string;
}

export function RunJobButton({ jobId }: RunJobButtonProps) {
  const router = useRouter();
  const { mutate, isPending, error } = useStartJobHistory(jobId);

  return (
    <div className="flex flex-col items-end gap-2">
      <Button variant="outlined" onClick={() => mutate(undefined, { onSuccess: ({ id }) => router.push(`/job-histories/${id}`) })} disabled={isPending}>
        <PlayIcon aria-hidden />
        {isPending ? 'Starting…' : 'Run now'}
      </Button>
      {error ? <ErrorState error={error} title="Unable to run job" /> : null}
    </div>
  );
}
