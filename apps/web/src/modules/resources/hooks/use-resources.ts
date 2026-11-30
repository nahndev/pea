import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ResourceInput, ResourceListParams } from '../resources.schemas';
import { resourcesService } from '../services/resources.service';

export const useResources = (params: ResourceListParams = {}) =>
  useQuery({ queryKey: ['resources', 'list', params], queryFn: () => resourcesService.list(params) });

export const useResource = (resourceId: string) =>
  useQuery({ queryKey: ['resources', resourceId], queryFn: () => resourcesService.get(resourceId) });

export const useCreateResource = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ResourceInput) => resourcesService.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['resources'] }),
  });
};

export const useUpdateResource = (resourceId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ResourceInput) => resourcesService.update(resourceId, input),
    onSuccess: () => Promise.all([queryClient.invalidateQueries({ queryKey: ['resources'] }), queryClient.invalidateQueries({ queryKey: ['jobs'] })]),
  });
};

export const useDeleteResource = (resourceId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => resourcesService.remove(resourceId),
    onSuccess: () => queryClient.removeQueries({ queryKey: ['resources', resourceId] }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['resources', 'list'] }),
  });
};
