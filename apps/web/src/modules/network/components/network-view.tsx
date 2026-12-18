'use client';

import { DEFAULT_SPEED_TEST_SIZE_MB, SPEED_TEST_SIZES_MB, type SpeedTestSizeMb } from '@tomato/constants';
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@tomato/ui';
import { RefreshCwIcon } from 'lucide-react';
import { useState } from 'react';
import { useSpeedTests } from '../hooks/use-speed-tests';
import { NETWORK_LOCATIONS } from '../network.constants';
import { SpeedTestCard } from './speed-test-card';

export function NetworkView() {
  const [sizeMb, setSizeMb] = useState<SpeedTestSizeMb>(DEFAULT_SPEED_TEST_SIZE_MB);
  const [run, setRun] = useState(0);
  const queries = useSpeedTests(sizeMb, run);
  const isRunning = queries.some(({ isPending }) => isPending);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Download speed from the API server, one location at a time.</p>
        <div className="flex items-center gap-2">
          <Select value={String(sizeMb)} onValueChange={(value) => setSizeMb(Number(value) as SpeedTestSizeMb)}>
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
          <Button size="sm" variant="outlined" intent="neutral" disabled={isRunning} onClick={() => setRun((value) => value + 1)}>
            <RefreshCwIcon aria-hidden className={isRunning ? 'animate-spin' : undefined} />
            Run again
          </Button>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {NETWORK_LOCATIONS.map((location, index) => {
          const { data, error, isFetching } = queries[index];
          return <SpeedTestCard key={location} location={location} result={data} error={error} isRunning={isFetching} />;
        })}
      </div>
    </div>
  );
}
