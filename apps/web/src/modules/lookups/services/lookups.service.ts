import type { LookupView } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';
import type { LookupInput, LookupListParams } from '../lookups.schemas';

export const lookupsService = {
  async list(params: LookupListParams) {
    const { data } = await apiClient.get<LookupView[]>('/lookups', { params });
    return data;
  },

  async get(id: string) {
    const { data } = await apiClient.get<LookupView>(`/lookups/${id}`);
    return data;
  },

  async create(input: LookupInput) {
    const { data } = await apiClient.post<LookupView>('/lookups', input);
    return data;
  },

  async update(id: string, input: LookupInput) {
    const { data } = await apiClient.patch<LookupView>(`/lookups/${id}`, input);
    return data;
  },

  async remove(id: string) {
    await apiClient.delete(`/lookups/${id}`);
  },
};
