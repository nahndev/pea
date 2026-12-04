import { IssueTemplatePlaceholder, JiraDescriptionFormat } from '@tomato/constants';
import type { IssueView, JiraIssueInput, JiraTemplateView } from '@tomato/types';
import { jiraTemplateToWiki } from '@/modules/platforms';
import { formatDateTime } from '@/shared/lib/format';
import { expandSubject } from '@/shared/lib/subject';
import { SEVERITY_STYLE } from '@/shared/lib/severity.constants';
import {
  ISSUE_EXPORT_FIELD_LABEL,
  ISSUE_EXPORT_FIELDS,
  ISSUE_SUBJECT_STATUS_STYLE,
  IssueExportField,
  RULE_TYPE_LABEL,
} from './issues.constants';
import type { IssueDetailsFields } from './issue-details';
import { issueTitle } from './issue-title';

export interface IssueExportRow extends IssueDetailsFields {
  title: string;
}

/** Same labels and date format as the issue card */
export const toIssueExportRow = (issue: IssueView): IssueExportRow => {
  const rule = RULE_TYPE_LABEL[issue.rule.type];
  return {
    title: issueTitle(rule, issue.subject),
    detail: issue.description ?? issue.rule.description,
    rule,
    severity: SEVERITY_STYLE[issue.severity].label,
    status: ISSUE_SUBJECT_STATUS_STYLE[issue.issueSubject.status].label,
    count: issue.issueCount,
    raised: formatDateTime(issue.createdAt),
    subject: expandSubject(issue.subject),
  };
};

const LIST_FIELDS = [
  IssueExportField.RULE,
  IssueExportField.SEVERITY,
  IssueExportField.STATUS,
  IssueExportField.COUNT,
  IssueExportField.RAISED,
] as const;

/** `Copy details` layout, keeping only `fields` */
const issueToMarkdown = (row: IssueExportRow, fields: readonly IssueExportField[]): string => {
  const has = (field: IssueExportField) => fields.includes(field);
  const list = LIST_FIELDS.filter((field) => has(field) && row[field] !== '').map((field) => `- **${ISSUE_EXPORT_FIELD_LABEL[field]}:** ${row[field]}`);
  return [
    has(IssueExportField.TITLE) && `## ${row.title}`,
    has(IssueExportField.DETAILS) && row.detail,
    list.length > 0 && list.join('\n'),
    has(IssueExportField.SUBJECT) && `**Subject**\n\n\`\`\`\n${row.subject}\n\`\`\``,
  ]
    .filter(Boolean)
    .join('\n\n');
};

const PLACEHOLDER_TOKEN = /\{\{\s*(\w+)\s*\}\}/g;

/** Replaces `{{key}}` tokens; unknown ones stay as typed */
export const fillTemplate = (text: string, values: Readonly<Record<string, string>>): string =>
  text.replace(PLACEHOLDER_TOKEN, (token, key: string) => (Object.hasOwn(values, key) ? values[key] : token));

const toPlaceholderValues = (row: IssueExportRow, url: string): Record<IssueTemplatePlaceholder, string> => ({
  [IssueTemplatePlaceholder.TITLE]: row.title,
  [IssueTemplatePlaceholder.DETAILS]: row.detail,
  [IssueTemplatePlaceholder.RULE]: row.rule,
  [IssueTemplatePlaceholder.SEVERITY]: row.severity,
  [IssueTemplatePlaceholder.STATUS]: row.status,
  [IssueTemplatePlaceholder.COUNT]: String(row.count),
  [IssueTemplatePlaceholder.RAISED]: row.raised,
  [IssueTemplatePlaceholder.SUBJECT]: row.subject,
  [IssueTemplatePlaceholder.URL]: url,
});

/** From the schema template: rich text as Jira markup, Markdown text as Markdown; linked to the issue page `url` */
export const toJiraIssueInput = (issue: IssueView, template: Pick<JiraTemplateView, 'summary' | 'description'>, url: string): JiraIssueInput => {
  const row = toIssueExportRow(issue);
  const values = toPlaceholderValues(row, url);
  const summary = fillTemplate(template.summary, values).trim() || row.title;
  const wiki = jiraTemplateToWiki(template.description, values);
  return wiki === null
    ? { issueId: issue.id, summary, description: fillTemplate(template.description, values), url }
    : { issueId: issue.id, summary, description: wiki, descriptionFormat: JiraDescriptionFormat.WIKI, url };
};

/** One section per issue; split by a rule when there is no title */
export const issuesToMarkdown = (rows: IssueExportRow[], fields: readonly IssueExportField[]): string =>
  rows.map((row) => issueToMarkdown(row, fields)).join(fields.includes(IssueExportField.TITLE) ? '\n\n' : '\n\n---\n\n');

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/** Quotes when needed; a leading formula char is neutralized so spreadsheets do not run log content */
const csvCell = (value: string | number): string => {
  const text = typeof value === 'string' && FORMULA_PREFIX.test(value) ? `'${value}` : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

/** Columns follow `ISSUE_EXPORT_FIELDS` order, whatever the order of `fields` */
export const issuesToCsv = (rows: IssueExportRow[], fields: readonly IssueExportField[]): string => {
  const columns = ISSUE_EXPORT_FIELDS.filter((field) => fields.includes(field));
  return [columns.map((field) => ISSUE_EXPORT_FIELD_LABEL[field]), ...rows.map((row) => columns.map((field) => row[field]))]
    .map((cells) => cells.map(csvCell).join(','))
    .join('\r\n');
};
