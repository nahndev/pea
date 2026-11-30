import type { JobHistorySummary, JobHistoryView, Paginated } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';
import { toOffset } from '@/shared/lib/pagination';
import { PAGE_SIZE } from '@/shared/lib/pagination.constants';
import type { JobHistoryListParams } from '../job-histories.schemas';

export const jobHistoriesService = {
  async list({ page, status }: JobHistoryListParams, jobId?: string) {
    const { data } = await apiClient.get<Paginated<JobHistorySummary>>('/job-histories', {
      params: { limit: PAGE_SIZE, offset: toOffset(page), status, jobId },
    });
    return data;
  },

  async get(id: string) {
    const { data } = await apiClient.get<JobHistoryView>(`/job-histories/${id}`);
    return data;
  },

  /** Runs the job now */
  async start(jobId: string) {
    const { data } = await apiClient.post<JobHistorySummary>('/job-histories', { jobId });
    return data;
  },
};
