import type { IssueSubjectStatus } from '@tomato/constants';
import type { IssueSubjectView, IssueView, Paginated } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';
import { toOffset } from '@/shared/lib/pagination';
import { PAGE_SIZE } from '@/shared/lib/pagination.constants';
import { EXPORT_PAGE_SIZE } from '../issues.constants';
import type { IssueListParams } from '../issues.schemas';

export const issuesService = {
  async list(analysisId: string, { page, status, severity, ruleType, ordering }: IssueListParams) {
    const { data } = await apiClient.get<Paginated<IssueView>>(`/analyses/${analysisId}/issues`, {
      params: { limit: PAGE_SIZE, offset: toOffset(page), status, severity, ruleType, ordering },
    });
    return data;
  },

  /** Every issue matching the filters, in `ordering` */
  async listAll(analysisId: string, { status, severity, ruleType, ordering }: IssueListParams) {
    const items: IssueView[] = [];
    let total = Infinity;
    while (items.length < total) {
      const { data } = await apiClient.get<Paginated<IssueView>>(`/analyses/${analysisId}/issues`, {
        params: { limit: EXPORT_PAGE_SIZE, offset: items.length, status, severity, ruleType, ordering },
      });
      if (data.items.length === 0) break;
      items.push(...data.items);
      total = data.total;
    }
    return items;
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
