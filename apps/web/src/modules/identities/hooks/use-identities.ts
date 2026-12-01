import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { IdentityAliasInput, IdentityListParams } from '../identities.schemas';
import { identitiesService } from '../services/identities.service';

export const useIdentities = (params: IdentityListParams) =>
  useQuery({ queryKey: ['identities', 'list', params], queryFn: () => identitiesService.list(params), placeholderData: keepPreviousData });

export const useIdentity = (identityId: string) => useQuery({ queryKey: ['identities', identityId], queryFn: () => identitiesService.get(identityId) });

/** Aliases show in issues and metrics, refetched with them */
export const useUpdateIdentityAlias = (identityId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: IdentityAliasInput) => identitiesService.updateAlias(identityId, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['identities'] }),
        queryClient.invalidateQueries({ queryKey: ['issues'] }),
        queryClient.invalidateQueries({ queryKey: ['metrics'] }),
      ]),
  });
};
