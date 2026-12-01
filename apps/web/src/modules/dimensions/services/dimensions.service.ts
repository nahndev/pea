import type { DimensionView, Paginated } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';
import { toOffset } from '@/shared/lib/pagination';
import { PAGE_SIZE } from '@/shared/lib/pagination.constants';
import type { DimensionAliasInput, DimensionListParams } from '../dimensions.schemas';

export const dimensionsService = {
  async list({ page, type, ordering }: DimensionListParams) {
    const { data } = await apiClient.get<Paginated<DimensionView>>('/dimensions', { params: { limit: PAGE_SIZE, offset: toOffset(page), type, ordering } });
    return data;
  },

  async get(id: string) {
    const { data } = await apiClient.get<DimensionView>(`/dimensions/${id}`);
    return data;
  },

  async updateAlias(id: string, input: DimensionAliasInput) {
    const { data } = await apiClient.patch<DimensionView>(`/dimensions/${id}`, input);
    return data;
  },
};
