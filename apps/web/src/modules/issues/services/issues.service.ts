import type { IssueSubjectStatus } from '@tomato/constants';
import type { DimensionValue, IssueSubjectView, IssueView, Paginated } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';
import { toOffset } from '@/shared/lib/pagination';
import { PAGE_SIZE } from '@/shared/lib/pagination.constants';
import type { IssueListParams } from '../issues.schemas';

export const issuesService = {
  async list(analysisId: string, { page, status, severity, ruleType, dimension, ordering }: IssueListParams) {
    const { data } = await apiClient.get<Paginated<IssueView>>(`/analyses/${analysisId}/issues`, {
      params: { limit: PAGE_SIZE, offset: toOffset(page), status, severity, ruleType, dimension, ordering },
      paramsSerializer: { indexes: null },
    });
    return data;
  },

  async listDimensions(analysisId: string) {
    const { data } = await apiClient.get<DimensionValue[]>(`/analyses/${analysisId}/issues/dimensions`);
    return data;
  },

  async get(id: string) {
    const { data } = await apiClient.get<IssueView>(`/issues/${id}`);
    return data;
  },

  async updateSubject(id: string, status: IssueSubjectStatus) {
    const { data } = await apiClient.patch<IssueSubjectView>(`/issue-subjects/${id}`, { status });
    return data;
  },
};
