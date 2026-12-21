import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type NetworkLocation, SpeedTestEventType } from '@tomato/constants';
import type { SpeedTestEvent, SpeedTestResultView } from '@tomato/types';
import { useEffect, useState } from 'react';
import { networkService } from '../services/network.service';

export type SpeedTestProgress = Extract<SpeedTestEvent, { type: typeof SpeedTestEventType.PROGRESS }>;

interface LiveRun {
  runId: string;
  results: Partial<Record<NetworkLocation, SpeedTestResultView>>;
  current: NetworkLocation | null;
  progress: SpeedTestProgress | null;
  isDone: boolean;
}

const emptyRun = (runId: string): LiveRun => ({ runId, results: {}, current: null, progress: null, isDone: false });

const applyEvent = (run: LiveRun, event: SpeedTestEvent): LiveRun => {
  switch (event.type) {
    case SpeedTestEventType.START:
      return { ...run, current: event.location, progress: null };
    case SpeedTestEventType.PROGRESS:
      return { ...run, progress: event };
    case SpeedTestEventType.RESULT:
      return { ...run, results: { ...run.results, [event.result.location]: event.result }, current: null, progress: null };
    case SpeedTestEventType.DONE:
      return { ...run, current: null, progress: null, isDone: true };
  }
};

export const useSpeedTestRuns = (page: number) =>
  useQuery({ queryKey: ['network', 'runs', page], queryFn: () => networkService.listRuns(page), placeholderData: keepPreviousData });

export const useCreateSpeedTestRun = () => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: (body: Parameters<typeof networkService.createRun>[0]) => networkService.createRun(body), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['network', 'runs'] }) });
};

/** Live state of a run from its SSE; a replayed event after a reconnect changes nothing */
export function useSpeedTestEvents(runId: string | null) {
  const queryClient = useQueryClient();
  const [live, setLive] = useState<LiveRun | null>(null);

  useEffect(() => {
    if (!runId) return;
    const source = networkService.events(runId);
    source.onmessage = (message: MessageEvent<string>) => {
      const event = JSON.parse(message.data) as SpeedTestEvent;
      setLive((previous) => applyEvent(previous?.runId === runId ? previous : emptyRun(runId), event));
      if (event.type === SpeedTestEventType.RESULT || event.type === SpeedTestEventType.DONE) void queryClient.invalidateQueries({ queryKey: ['network', 'runs'] });
      if (event.type === SpeedTestEventType.DONE) source.close();
    };
    return () => source.close();
  }, [runId, queryClient]);

  return live?.runId === runId ? live : null;
}
