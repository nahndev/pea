import { AnalysisSchema, IssueSubjectStatus, RuleType, Severity, SubjectType } from '@tomato/constants';
import type { IssueView } from '@tomato/types';
import { describe, expect, it } from 'vitest';
import { ISSUE_EXPORT_FIELDS, IssueExportField } from './issues.constants';
import { issueDetails } from './issue-details';
import { fillTemplate, type IssueExportRow, issuesToCsv, issuesToMarkdown, toJiraIssueInput } from './issue-export';

const row: IssueExportRow = {
  title: '[Frequent N+1 query] users - GET /users',
  detail: 'The same query runs 12 times in one request',
  rule: 'Frequent N+1 query',
  severity: 'High',
  status: 'To review',
  count: 3,
  raised: '1 Dec 2026, 10:00',
  subject: 'SELECT * FROM users WHERE id = ?',
};

describe('issuesToMarkdown', () => {
  it('writes one titled section per issue with the Copy details body', () => {
    const { title, ...fields } = row;

    expect(issuesToMarkdown([row, { ...row, title: 'Second' }], ISSUE_EXPORT_FIELDS)).toBe(
      `## ${title}\n\n${issueDetails(fields)}\n\n## Second\n\n${issueDetails(fields)}`,
    );
  });

  it('keeps only the picked fields', () => {
    expect(issuesToMarkdown([row], [IssueExportField.STATUS, IssueExportField.RULE, IssueExportField.TITLE])).toBe(
      `## ${row.title}\n\n- **Rule:** Frequent N+1 query\n- **Status:** To review`,
    );
  });

  it('splits issues with a rule when there is no title', () => {
    expect(issuesToMarkdown([row, row], [IssueExportField.SEVERITY])).toBe('- **Severity:** High\n\n---\n\n- **Severity:** High');
  });
});

describe('issuesToCsv', () => {
  it('writes the header then one line per issue', () => {
    expect(issuesToCsv([row], ISSUE_EXPORT_FIELDS)).toBe(
      [
        'Title,Rule,Severity,Status,Count,Raised,Details,Subject',
        '[Frequent N+1 query] users - GET /users,Frequent N+1 query,High,To review,3,"1 Dec 2026, 10:00",The same query runs 12 times in one request,SELECT * FROM users WHERE id = ?',
      ].join('\r\n'),
    );
  });

  it('keeps only the picked columns, in the default order', () => {
    expect(issuesToCsv([row], [IssueExportField.STATUS, IssueExportField.RULE])).toBe('Rule,Status\r\nFrequent N+1 query,To review');
  });

  it('quotes cells with quotes or line breaks', () => {
    const [, line] = issuesToCsv([{ ...row, subject: 'SELECT "name"\nFROM users' }], [IssueExportField.SUBJECT]).split('\r\n');

    expect(line).toBe('"SELECT ""name""\nFROM users"');
  });

  it('neutralizes cells that a spreadsheet would run as a formula', () => {
    const [, line] = issuesToCsv([{ ...row, subject: '=HYPERLINK("x")' }], [IssueExportField.SUBJECT]).split('\r\n');

    expect(line).toBe('"\'=HYPERLINK(""x"")"');
  });
});

describe('toJiraIssueInput', () => {
  const issue: IssueView = {
    id: 'i-1',
    severity: Severity.HIGH,
    description: 'The same query runs 12 times in one request',
    subject: { uuid: 'su-1', type: SubjectType.QUERY, name: 'users', qualifier: 'GET /users', description: 'SELECT * FROM users WHERE id = ?' },
    issueSubject: { id: 'is-1', status: IssueSubjectStatus.TO_REVIEW, links: [] },
    issueCount: 3,
    createdAt: '2026-12-01T03:00:00.000Z',
    rule: { id: 'r-1', schema: AnalysisSchema.N_PLUS_ONE, type: RuleType.N_PLUS_ONE_QUERY, description: 'N+1' },
  };

  const url = 'https://pea.test/analyses/a-1/issues/i-1';

  it('fills a Markdown template and links the issue page', () => {
    const template = { summary: '[N+1] {{ subject }}', description: '{{details}} ({{count}}x, {{severity}})\n\n{{url}}' };

    expect(toJiraIssueInput(issue, template, url)).toEqual({
      issueId: 'i-1',
      summary: '[N+1] SELECT * FROM users WHERE id = ?',
      description: `The same query runs 12 times in one request (3x, High)\n\n${url}`,
      url,
    });
  });

  it('sends a rich text template as Jira markup', () => {
    const paragraph = (children: object[]) => ({ type: 'paragraph', version: 1, direction: null, format: '', indent: 0, textFormat: 0, textStyle: '', children });
    const description = JSON.stringify({
      root: {
        type: 'root',
        version: 1,
        direction: null,
        format: '',
        indent: 0,
        children: [
          paragraph([
            { type: 'text', version: 1, text: 'Count', format: 1, style: '', mode: 'normal', detail: 0 },
            { type: 'text', version: 1, text: ' ', format: 0, style: '', mode: 'normal', detail: 0 },
            { type: 'template-placeholder', version: 1, placeholder: 'count' },
          ]),
        ],
      },
    });

    expect(toJiraIssueInput(issue, { summary: '{{rule}}', description }, url)).toEqual({
      issueId: 'i-1',
      summary: 'Frequent N+1 query',
      description: '*Count* 3',
      descriptionFormat: 'wiki',
      url,
    });
  });

  it('falls back to the title when the filled summary is empty', () => {
    expect(toJiraIssueInput(issue, { summary: '  ', description: '' }, url).summary).toBe('[Frequent N+1 query] users - GET /users');
  });
});

describe('fillTemplate', () => {
  it('keeps unknown tokens and inserts values as typed', () => {
    expect(fillTemplate('{{title}} {{nope}} {{constructor}}', { title: 'Cost $& $1' })).toBe('Cost $& $1 {{nope}} {{constructor}}');
  });
});
