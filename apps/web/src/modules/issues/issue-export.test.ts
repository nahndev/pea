import { describe, expect, it } from 'vitest';
import { ISSUE_EXPORT_FIELDS, IssueExportField } from './issues.constants';
import { issueDetails } from './issue-details';
import { type IssueExportRow, issuesToCsv, issuesToMarkdown } from './issue-export';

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
    const [, line] = issuesToCsv([{ ...row, subject: 'SELECT "name"\nFROM users' }], ISSUE_EXPORT_FIELDS).split('\r\n');

    expect(line.endsWith(',"SELECT ""name""\nFROM users"')).toBe(true);
  });

  it('neutralizes cells that a spreadsheet would run as a formula', () => {
    const [, line] = issuesToCsv([{ ...row, subject: '=HYPERLINK("x")' }], ISSUE_EXPORT_FIELDS).split('\r\n');

    expect(line.endsWith(',"\'=HYPERLINK(""x"")"')).toBe(true);
  });
});
