'use client';

import { DEFAULT_SPEED_TEST_SIZE_MB, SPEED_TEST_SIZES_MB, type SpeedTestSizeMb } from '@tomato/constants';
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@tomato/ui';
import { PlayIcon } from 'lucide-react';
import { useState } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { useCreateSpeedTestRun, useSpeedTestEvents, useSpeedTestRuns } from '../hooks/use-speed-tests';
import { NETWORK_LOCATIONS } from '../network.constants';
import type { NetworkParams } from '../network.schemas';
import { SpeedTestCard } from './speed-test-card';
import { SpeedTestHistory } from './speed-test-history';

/** Measures only on `Run test`; follows the running run live (also one started elsewhere), else shows the latest saved one */
export function NetworkView({ page }: NetworkParams) {
  const [sizeMb, setSizeMb] = useState<SpeedTestSizeMb>(DEFAULT_SPEED_TEST_SIZE_MB);
  const { mutate: createRun, data: created, error, isPending } = useCreateSpeedTestRun();
  const { data: latestPage } = useSpeedTestRuns(1);
  const latest = latestPage?.items[0];
  const watchedId = latest?.isRunning ? latest.id : (created?.id ?? null);
  const live = useSpeedTestEvents(watchedId);
  const isRunning = isPending || Boolean(watchedId && live && !live.isDone) || Boolean(latest?.isRunning);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">Download speed from the API server, one location after another.</p>
          <div className="flex items-center gap-2">
            <Select value={String(sizeMb)} onValueChange={(value) => setSizeMb(Number(value) as SpeedTestSizeMb)} disabled={isRunning}>
              <SelectTrigger aria-label="Download size" size="sm" className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SPEED_TEST_SIZES_MB.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size} MB
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" disabled={isRunning} onClick={() => createRun(sizeMb)}>
              <PlayIcon aria-hidden />
              {isRunning ? 'Testing…' : 'Run test'}
            </Button>
          </div>
        </div>
        {error ? <ErrorState error={error} title="Unable to run the speed test" /> : null}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {NETWORK_LOCATIONS.map((location) => {
            const result = live ? live.results[location] : latest?.results.find((item) => item.location === location);
            const isTesting = live?.current === location;
            return (
              <SpeedTestCard
                key={location}
                location={location}
                result={result}
                isTesting={isTesting}
                isWaiting={Boolean(live && !live.isDone && !isTesting && !result)}
                progress={isTesting ? live.progress : null}
              />
            );
          })}
        </div>
      </div>
      <SpeedTestHistory page={page} />
    </div>
  );
}
