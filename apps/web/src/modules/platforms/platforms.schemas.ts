import {
  JIRA_ISSUE_KEY_PATTERN,
  JIRA_LABEL_PATTERN,
  MAX_JIRA_LABEL_LENGTH,
  MAX_JIRA_LABELS,
  MAX_JIRA_TEMPLATE_DESCRIPTION_LENGTH,
  MAX_JIRA_TEMPLATE_SUMMARY_LENGTH,
  MAX_PLATFORM_TOKEN_LENGTH,
  MAX_PLATFORM_URL_LENGTH,
  PlatformFeature,
} from '@tomato/constants';
import { z } from 'zod';

/** Labels typed as `perf, backend` or `perf backend`; Jira labels have no spaces */
export const parseLabels = (text: string): string[] => [...new Set(text.split(/[\s,]+/).filter(Boolean))];

export const jiraConnectionSchema = z.object({
  url: z
    .string('required')
    .trim()
    .min(1, 'required')
    .max(MAX_PLATFORM_URL_LENGTH, 'too_long_url')
    .transform((value) => value.replace(/\/+$/, ''))
    .pipe(z.url({ protocol: /^https$/, error: 'invalid_url' })),
  email: z.string('required').trim().min(1, 'required').max(255, 'too_long').pipe(z.email('invalid_email')),
  /** Empty keeps the saved token */
  apiToken: z
    .string()
    .trim()
    .max(MAX_PLATFORM_TOKEN_LENGTH, 'too_long_token')
    .transform((value) => value || undefined),
});

export type JiraConnectionInput = z.infer<typeof jiraConnectionSchema>;

export const jiraPlatformSchema = jiraConnectionSchema.extend({
  isActive: z.boolean(),
  features: z.array(z.enum(Object.values(PlatformFeature), 'invalid')),
  projectKey: z.string('required_project').trim().min(1, 'required_project').max(255, 'too_long'),
});

export type JiraPlatformInput = z.infer<typeof jiraPlatformSchema>;

export const jiraTemplateSchema = z.object({
  summary: z.string().trim().min(1, 'required_summary').max(MAX_JIRA_TEMPLATE_SUMMARY_LENGTH, 'too_long_summary'),
  description: z.string().max(MAX_JIRA_TEMPLATE_DESCRIPTION_LENGTH, 'too_long_description'),
  issueType: z.string('required_issue_type').trim().min(1, 'required_issue_type').max(255, 'too_long'),
  labels: z
    .array(z.string().regex(JIRA_LABEL_PATTERN, 'invalid_label').max(MAX_JIRA_LABEL_LENGTH, 'too_long_label'))
    .max(MAX_JIRA_LABELS, 'too_many_labels'),
  parentKey: z
    .string()
    .trim()
    .refine((value) => value === '' || JIRA_ISSUE_KEY_PATTERN.test(value), 'invalid_parent_key'),
});

export type JiraTemplateInput = z.infer<typeof jiraTemplateSchema>;
