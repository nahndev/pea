import type { JiraConnectionCheck, JiraExportResult, JiraIssueInput, JiraPlatformView, PlatformSummary } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';
import type { JiraConnectionInput, JiraPlatformInput } from '../platforms.schemas';

export const platformsService = {
  async list() {
    const { data } = await apiClient.get<PlatformSummary[]>('/platforms');
    return data;
  },

  async getJira() {
    const { data } = await apiClient.get<JiraPlatformView>('/platforms/jira');
    return data;
  },

  async saveJira(input: JiraPlatformInput) {
    const { data } = await apiClient.put<JiraPlatformView>('/platforms/jira', input);
    return data;
  },

  async checkJira(input: JiraConnectionInput) {
    const { data } = await apiClient.post<JiraConnectionCheck>('/platforms/jira/connections', input);
    return data;
  },

  async exportJiraIssues(issues: JiraIssueInput[]) {
    const { data } = await apiClient.post<JiraExportResult[]>('/platforms/jira/issues', { issues });
    return data;
  },
};
