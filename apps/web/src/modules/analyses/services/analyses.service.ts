import { AnalysisSchema } from '@tomato/constants';
import type { AnalysisDetail, AnalysisSummary, Paginated } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';
import { toOffset } from '@/shared/lib/pagination';
import { PAGE_SIZE } from '@/shared/lib/pagination.constants';
import { API_METRIC_FILE_FIELD, BUG_LOG_FILE_FIELD, FRONTEND_METRIC_FILE_FIELD, N_PLUS_ONE_LOG_FILE_FIELD } from '../analyses.constants';
import type { CreateAnalysisInput } from '../analyses.schemas';

export const analysesService = {
  async listByRepo(repoId: string, schema: AnalysisSchema, page: number, ordering: string | undefined) {
    const { data } = await apiClient.get<Paginated<AnalysisSummary>>(`/repos/${repoId}/analyses`, {
      params: { schema, limit: PAGE_SIZE, offset: toOffset(page), ordering },
    });
    return data;
  },

  async get(id: string) {
    const { data } = await apiClient.get<AnalysisDetail>(`/analyses/${id}`);
    return data;
  },

  async create(input: CreateAnalysisInput) {
    const body = new FormData();
    body.set('repo', input.repo);
    body.set('schema', input.schema);
    body.set('title', input.title);
    if (input.schema === AnalysisSchema.BUG) {
      body.set(BUG_LOG_FILE_FIELD.name, input.bug_log);
    } else if (input.schema === AnalysisSchema.FRONTEND) {
      body.set(FRONTEND_METRIC_FILE_FIELD.name, input.frontend_metric);
    } else if (input.schema === AnalysisSchema.N_PLUS_ONE) {
      body.set(N_PLUS_ONE_LOG_FILE_FIELD.name, input.n_plus_one_log);
    } else {
      body.set(API_METRIC_FILE_FIELD.name, input.api_metric);
    }
    if (input.addOn) body.set('addOn', input.addOn);
    const { data } = await apiClient.post<{ id: string }>('/analyses', body);
    return data;
  },

  async rerun(id: string) {
    const { data } = await apiClient.post<{ id: string }>(`/analyses/${id}/results`);
    return data;
  },

  async remove(id: string) {
    await apiClient.delete(`/analyses/${id}`);
  },
};
