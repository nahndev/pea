import type { JobSummary, JobView } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';
import type { JobInput, JobListParams } from '../jobs.schemas';

export const jobsService = {
  async list(params: JobListParams) {
    const { data } = await apiClient.get<JobSummary[]>('/jobs', { params });
    return data;
  },

  async get(id: string) {
    const { data } = await apiClient.get<JobView>(`/jobs/${id}`);
    return data;
  },

  async create(input: JobInput) {
    const { data } = await apiClient.post<JobView>('/jobs', input);
    return data;
  },

  async update(id: string, input: JobInput) {
    const { data } = await apiClient.patch<JobView>(`/jobs/${id}`, input);
    return data;
  },

  async remove(id: string) {
    await apiClient.delete(`/jobs/${id}`);
  },
};
