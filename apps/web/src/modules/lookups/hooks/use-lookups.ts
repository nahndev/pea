import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { LookupInput, LookupListParams } from '../lookups.schemas';
import { lookupsService } from '../services/lookups.service';

export const useLookups = (params: LookupListParams = {}) => useQuery({ queryKey: ['lookups', 'list', params], queryFn: () => lookupsService.list(params) });

export const useLookup = (lookupId: string) => useQuery({ queryKey: ['lookups', lookupId], queryFn: () => lookupsService.get(lookupId) });

export const useCreateLookup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LookupInput) => lookupsService.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['lookups'] }),
  });
};

export const useUpdateLookup = (lookupId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LookupInput) => lookupsService.update(lookupId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['lookups'] }),
  });
};

export const useDeleteLookup = (lookupId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => lookupsService.remove(lookupId),
    onSuccess: () => queryClient.removeQueries({ queryKey: ['lookups', lookupId] }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['lookups', 'list'] }),
  });
};
