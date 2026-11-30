import type { LogSourceView } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';
import type { LogSourceInput, LogSourceListParams } from '../log-sources.schemas';

export const logSourcesService = {
  async list(params: LogSourceListParams) {
    const { data } = await apiClient.get<LogSourceView[]>('/log-sources', { params });
    return data;
  },

  async get(id: string) {
    const { data } = await apiClient.get<LogSourceView>(`/log-sources/${id}`);
    return data;
  },

  async create(input: LogSourceInput) {
    const { data } = await apiClient.post<LogSourceView>('/log-sources', input);
    return data;
  },

  async update(id: string, input: LogSourceInput) {
    const { data } = await apiClient.patch<LogSourceView>(`/log-sources/${id}`, input);
    return data;
  },

  async remove(id: string) {
    await apiClient.delete(`/log-sources/${id}`);
  },
};
