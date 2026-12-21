'use client';

import { DEFAULT_SPEED_TEST_SIZE_MB, type NetworkLocation, SPEED_TEST_SIZES_MB, type SpeedTestSizeMb } from '@tomato/constants';
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@tomato/ui';
import { PlayIcon } from 'lucide-react';
import { useState } from 'react';
import { ErrorState } from '@/shared/components/error-state';
import { useCreateSpeedTestRun, useSpeedTestEvents, useSpeedTestRuns } from '../hooks/use-speed-tests';
import { NETWORK_LOCATIONS } from '../network.constants';
import type { NetworkParams } from '../network.schemas';
import { SpeedTestCard } from './speed-test-card';
import { SpeedTestHistory } from './speed-test-history';

/** Measures only on `Run test` (all locations) or a card's play (that one); follows the running run live (also one started elsewhere), else shows each location's latest saved result */
export function NetworkView({ page }: NetworkParams) {
  const [sizeMb, setSizeMb] = useState<SpeedTestSizeMb>(DEFAULT_SPEED_TEST_SIZE_MB);
  const { mutate: createRun, data: created, error, isPending } = useCreateSpeedTestRun();
  const { data: latestPage } = useSpeedTestRuns(1);
  const latest = latestPage?.items[0];
  const watched = latest?.isRunning ? latest : (created ?? null);
  const live = useSpeedTestEvents(watched?.id ?? null);
  const isRunning = isPending || Boolean(watched && live && !live.isDone) || Boolean(latest?.isRunning);
  const run = (locations?: NetworkLocation[]) => createRun({ sizeMb, locations });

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
            <Button size="sm" disabled={isRunning} onClick={() => run()}>
              <PlayIcon aria-hidden />
              {isRunning ? 'Testing…' : 'Run test'}
            </Button>
          </div>
        </div>
        {error ? <ErrorState error={error} title="Unable to run the speed test" /> : null}
        <div className="grid gap-4 md:grid-cols-2">
          {NETWORK_LOCATIONS.map((location) => {
            const isInLive = Boolean(live && watched?.locations.includes(location));
            const result = isInLive ? live?.results[location] : latestPage?.items.flatMap((item) => item.results).find((item) => item.location === location);
            const isTesting = live?.current === location;
            return (
              <SpeedTestCard
                key={location}
                location={location}
                result={result}
                isTesting={isTesting}
                isWaiting={Boolean(isInLive && !live?.isDone && !isTesting && !result)}
                progress={isTesting ? live.progress : null}
                onRun={() => run([location])}
                canRun={!isRunning}
              />
            );
          })}
        </div>
      </div>
      <SpeedTestHistory page={page} />
    </div>
  );
}
