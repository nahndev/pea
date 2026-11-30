'use client';

import { Button } from '@tomato/ui';
import { PlayIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ErrorState } from '@/shared/components/error-state';
import { getApiError } from '@/shared/lib/api-client';
import { getErrorMessage } from '@/shared/lib/error-messages';
import { useStartJobHistory } from '../hooks/use-job-histories';
import { jobHistoryHref } from '../job-history-href';

interface RunJobButtonProps {
  jobId: string;
  /** Small button with an inline error, for table rows */
  isCompact?: boolean;
}

export function RunJobButton({ jobId, isCompact = false }: RunJobButtonProps) {
  const router = useRouter();
  const { mutate, isPending, error } = useStartJobHistory(jobId);
  const run = () => mutate(undefined, { onSuccess: ({ id }) => router.push(jobHistoryHref(id)) });

  if (isCompact)
    return (
      <div className="flex flex-col items-end gap-1">
        <Button variant="outlined" size="sm" onClick={run} disabled={isPending}>
          <PlayIcon aria-hidden />
          {isPending ? 'Starting…' : 'Run'}
        </Button>
        {error ? (
          <p role="alert" className="text-xs text-danger">
            {getErrorMessage(getApiError(error).code)}
          </p>
        ) : null}
      </div>
    );

  return (
    <div className="flex flex-col items-end gap-2">
      <Button variant="outlined" onClick={run} disabled={isPending}>
        <PlayIcon aria-hidden />
        {isPending ? 'Starting…' : 'Run now'}
      </Button>
      {error ? <ErrorState error={error} title="Unable to run job" /> : null}
    </div>
  );
}
