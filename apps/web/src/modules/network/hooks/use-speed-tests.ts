import type { NetworkLocation, SpeedTestSizeMb } from '@tomato/constants';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { NETWORK_LOCATIONS } from '../network.constants';
import { networkService } from '../services/network.service';

const speedTestKey = (location: NetworkLocation, sizeMb: SpeedTestSizeMb, run: number) => ['network', 'speed-tests', location, sizeMb, run] as const;

/** One location at a time, so the tests do not share the bandwidth; a new `run` tests again */
export function useSpeedTests(sizeMb: SpeedTestSizeMb, run: number) {
  const queryClient = useQueryClient();
  const isSettled = (location: NetworkLocation) => {
    const status = queryClient.getQueryState(speedTestKey(location, sizeMb, run))?.status;
    return status === 'success' || status === 'error';
  };

  return useQueries({
    queries: NETWORK_LOCATIONS.map((location, index) => ({
      queryKey: speedTestKey(location, sizeMb, run),
      queryFn: ({ signal }: { signal: AbortSignal }) => networkService.runSpeedTest({ location, sizeMb }, signal),
      enabled: index === 0 || isSettled(NETWORK_LOCATIONS[index - 1]),
      staleTime: Infinity,
      gcTime: 0,
      retry: false,
      refetchOnWindowFocus: false,
    })),
  });
}
