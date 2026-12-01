import type { IdentityView, Paginated } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';
import { toOffset } from '@/shared/lib/pagination';
import { PAGE_SIZE } from '@/shared/lib/pagination.constants';
import type { IdentityAliasInput, IdentityListParams } from '../identities.schemas';

export const identitiesService = {
  async list({ page, type, ordering }: IdentityListParams) {
    const { data } = await apiClient.get<Paginated<IdentityView>>('/identities', { params: { limit: PAGE_SIZE, offset: toOffset(page), type, ordering } });
    return data;
  },

  async get(id: string) {
    const { data } = await apiClient.get<IdentityView>(`/identities/${id}`);
    return data;
  },

  async updateAlias(id: string, input: IdentityAliasInput) {
    const { data } = await apiClient.patch<IdentityView>(`/identities/${id}`, input);
    return data;
  },
};
