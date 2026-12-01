'use client';

import type { LookupView } from '@tomato/types';
import { Button } from '@tomato/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { useDeleteLookup } from '../hooks/use-lookups';

interface LookupDeleteSectionProps {
  lookup: LookupView;
}

export function LookupDeleteSection({ lookup }: LookupDeleteSectionProps) {
  const router = useRouter();
  const { mutate, isPending, error } = useDeleteLookup(lookup.id);
  const [isConfirming, setIsConfirming] = useState(false);

  return (
    <section className="flex flex-col gap-3 rounded-lg border bg-card p-5 shadow-card">
      <h2 className="text-sm font-medium">Delete lookup</h2>
      <p className="text-sm text-muted-foreground">The raw value is shown again. This cannot be undone.</p>
      {error ? <ErrorState error={error} title="Unable to delete lookup" /> : null}
      <div className="flex gap-3">
        {isConfirming ? (
          <>
            <Button intent="danger" size="sm" onClick={() => mutate(undefined, { onSuccess: () => router.push('/lookups') })} disabled={isPending}>
              {isPending ? 'Deleting…' : `Delete ${lookup.display}`}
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
