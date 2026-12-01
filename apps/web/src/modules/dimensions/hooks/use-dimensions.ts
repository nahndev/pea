import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { DimensionAliasInput, DimensionListParams } from '../dimensions.schemas';
import { dimensionsService } from '../services/dimensions.service';

export const useDimensions = (params: DimensionListParams) =>
  useQuery({ queryKey: ['dimensions', 'list', params], queryFn: () => dimensionsService.list(params), placeholderData: keepPreviousData });

export const useDimension = (dimensionId: string) => useQuery({ queryKey: ['dimensions', dimensionId], queryFn: () => dimensionsService.get(dimensionId) });

/** Aliases show in issues and metrics, refetched with them */
export const useUpdateDimensionAlias = (dimensionId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: DimensionAliasInput) => dimensionsService.updateAlias(dimensionId, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['dimensions'] }),
        queryClient.invalidateQueries({ queryKey: ['issues'] }),
        queryClient.invalidateQueries({ queryKey: ['metrics'] }),
      ]),
  });
};
