'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type AnalysisSchema, MAX_JIRA_EXPORT_ISSUES, Permission, type PlatformFeature, PlatformType } from '@tomato/constants';
import type { JiraExportResult, JiraIssueInput, JiraPlatformView } from '@tomato/types';
import { useState } from 'react';
import { useHasPermission } from '@/modules/auth';
import type { JiraConnectionInput, JiraPlatformInput, JiraTemplateInput } from '../platforms.schemas';
import { platformsService } from '../services/platforms.service';

export const usePlatforms = () => useQuery({ queryKey: ['platforms', 'list'], queryFn: () => platformsService.list() });

export const useJiraPlatform = () => useQuery({ queryKey: ['platforms', 'jira'], queryFn: () => platformsService.getJira() });

export const useSaveJiraPlatform = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: JiraPlatformInput) => platformsService.saveJira(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['platforms'] }),
  });
};

export const useCheckJiraConnection = () => useMutation({ mutationFn: (input: JiraConnectionInput) => platformsService.checkJira(input) });

/** Projects of the saved connection */
export const useJiraProjects = ({ url, email, isConfigured, hasApiToken }: JiraPlatformView) =>
  useQuery({
    queryKey: ['platforms', 'jira', 'projects', url, email],
    queryFn: async () => (await platformsService.checkJira({ url, email, apiToken: undefined })).projects,
    enabled: isConfigured && hasApiToken,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

/** Checks a key with the saved connection, e.g. an epic */
export const useFindJiraIssue = () => useMutation({ mutationFn: (key: string) => platformsService.findJiraIssue(key) });

export const useJiraTemplates = (isEnabled = true) =>
  useQuery({ queryKey: ['platforms', 'jira', 'templates'], queryFn: () => platformsService.listJiraTemplates(), enabled: isEnabled });

export const useSaveJiraTemplate = (schema: AnalysisSchema) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: JiraTemplateInput) => platformsService.saveJiraTemplate(schema, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['platforms', 'jira', 'templates'] }),
  });
};

export const useRemoveJiraTemplate = (schema: AnalysisSchema) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => platformsService.removeJiraTemplate(schema),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['platforms', 'jira', 'templates'] }),
  });
};

/** Whether Jira is active with `feature` on */
export const useHasJiraFeature = (feature: PlatformFeature) => {
  const { data } = usePlatforms();
  return Boolean(data?.some(({ type, isActive, features }) => type === PlatformType.JIRA && isActive && features.includes(feature)));
};

/** Sends `MAX_JIRA_EXPORT_ISSUES` issues per request so a long export does not time out */
export const useExportToJira = () => {
  const queryClient = useQueryClient();
  const [doneCount, setDoneCount] = useState(0);
  const canExport = useHasPermission(Permission.REPO_ANALYSIS);
  const mutation = useMutation({
    mutationFn: async (issues: JiraIssueInput[]) => {
      setDoneCount(0);
      const results: JiraExportResult[] = [];
      for (let start = 0; start < issues.length; start += MAX_JIRA_EXPORT_ISSUES) {
        results.push(...(await platformsService.exportJiraIssues(issues.slice(start, start + MAX_JIRA_EXPORT_ISSUES))));
        setDoneCount(results.length);
      }
      return results;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['issues'] }),
  });
  return { ...mutation, doneCount, canExport };
};
