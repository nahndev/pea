import type { AnalysisSchema } from '@tomato/constants';
import type { JiraConnectionCheck, JiraExportResult, JiraIssueInput, JiraIssueSummary, JiraPlatformView, JiraTemplateView, PlatformSummary } from '@tomato/types';
import { apiClient } from '@/shared/lib/api-client';
import type { JiraConnectionInput, JiraPlatformInput, JiraTemplateInput } from '../platforms.schemas';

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

  async findJiraIssue(key: string) {
    const { data } = await apiClient.get<JiraIssueSummary>(`/platforms/jira/issues/${encodeURIComponent(key)}`);
    return data;
  },

  async listJiraTemplates() {
    const { data } = await apiClient.get<JiraTemplateView[]>('/platforms/jira/templates');
    return data;
  },

  async saveJiraTemplate(schema: AnalysisSchema, input: JiraTemplateInput) {
    const { data } = await apiClient.put<JiraTemplateView>(`/platforms/jira/templates/${schema}`, input);
    return data;
  },

  async removeJiraTemplate(schema: AnalysisSchema) {
    await apiClient.delete(`/platforms/jira/templates/${schema}`);
  },
};
