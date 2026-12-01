import type { IssueView } from '@tomato/types';
import { formatDateTime } from '@/shared/lib/format';
import { SEVERITY_STYLE } from '@/shared/lib/severity.constants';
import { ISSUE_SUBJECT_STATUS_STYLE, RULE_TYPE_LABEL } from './issues.constants';
import { type IssueDetailsFields, issueDetails } from './issue-details';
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
    subject: issue.subject.description,
  };
};

/** One `## <title>` section per issue, with the `Copy details` body */
export const issuesToMarkdown = (rows: IssueExportRow[]): string =>
  rows.map(({ title, ...fields }) => `## ${title}\n\n${issueDetails(fields)}`).join('\n\n');

const CSV_COLUMNS = [
  ['Title', 'title'],
  ['Rule', 'rule'],
  ['Severity', 'severity'],
  ['Status', 'status'],
  ['Count', 'count'],
  ['Raised', 'raised'],
  ['Details', 'detail'],
  ['Subject', 'subject'],
] as const satisfies ReadonlyArray<readonly [string, keyof IssueExportRow]>;

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/** Quotes when needed; a leading formula char is neutralized so spreadsheets do not run log content */
const csvCell = (value: string | number): string => {
  const text = typeof value === 'string' && FORMULA_PREFIX.test(value) ? `'${value}` : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

export const issuesToCsv = (rows: IssueExportRow[]): string =>
  [CSV_COLUMNS.map(([header]) => header), ...rows.map((row) => CSV_COLUMNS.map(([, key]) => row[key]))]
    .map((cells) => cells.map(csvCell).join(','))
    .join('\r\n');
