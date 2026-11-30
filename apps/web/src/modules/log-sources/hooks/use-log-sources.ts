import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { LogSourceInput, LogSourceListParams } from '../log-sources.schemas';
import { logSourcesService } from '../services/log-sources.service';

export const useLogSources = (params: LogSourceListParams = {}) =>
  useQuery({ queryKey: ['log-sources', 'list', params], queryFn: () => logSourcesService.list(params) });

export const useLogSource = (logSourceId: string) =>
  useQuery({ queryKey: ['log-sources', logSourceId], queryFn: () => logSourcesService.get(logSourceId) });

export const useCreateLogSource = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LogSourceInput) => logSourcesService.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['log-sources'] }),
  });
};

export const useUpdateLogSource = (logSourceId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LogSourceInput) => logSourcesService.update(logSourceId, input),
    onSuccess: () => Promise.all([queryClient.invalidateQueries({ queryKey: ['log-sources'] }), queryClient.invalidateQueries({ queryKey: ['jobs'] })]),
  });
};

export const useDeleteLogSource = (logSourceId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => logSourcesService.remove(logSourceId),
    onSuccess: () => queryClient.removeQueries({ queryKey: ['log-sources', logSourceId] }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['log-sources', 'list'] }),
  });
};
