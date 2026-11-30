import type { ResourceView } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';
import type { ResourceInput, ResourceListParams } from '../resources.schemas';

export const resourcesService = {
  async list(params: ResourceListParams) {
    const { data } = await apiClient.get<ResourceView[]>('/resources', { params });
    return data;
  },

  async get(id: string) {
    const { data } = await apiClient.get<ResourceView>(`/resources/${id}`);
    return data;
  },

  async create(input: ResourceInput) {
    const { data } = await apiClient.post<ResourceView>('/resources', input);
    return data;
  },

  async update(id: string, input: ResourceInput) {
    const { data } = await apiClient.patch<ResourceView>(`/resources/${id}`, input);
    return data;
  },

  async remove(id: string) {
    await apiClient.delete(`/resources/${id}`);
  },
};
