import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { JobHistoryStatus } from '@tomato/constants';
import { JOB_HISTORY_POLL_INTERVAL_MS } from '../job-histories.constants';
import type { JobHistoryListParams } from '../job-histories.schemas';
import { jobHistoriesService } from '../services/job-histories.service';

const isRunning = ({ status }: { status: JobHistoryStatus }) => status === JobHistoryStatus.RUNNING;

export const useJobHistories = (params: JobHistoryListParams, jobId?: string) =>
  useQuery({
    queryKey: ['job-histories', 'list', { ...params, jobId }],
    queryFn: () => jobHistoriesService.list(params, jobId),
    refetchInterval: ({ state }) => (state.data?.items.some(isRunning) ? JOB_HISTORY_POLL_INTERVAL_MS : false),
  });

export const useJobHistory = (id: string) =>
  useQuery({
    queryKey: ['job-histories', id],
    queryFn: () => jobHistoriesService.get(id),
    refetchInterval: ({ state }) => (state.data && isRunning(state.data) ? JOB_HISTORY_POLL_INTERVAL_MS : false),
  });

export const useStartJobHistory = (jobId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => jobHistoriesService.start(jobId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['job-histories', 'list'] }),
  });
};
