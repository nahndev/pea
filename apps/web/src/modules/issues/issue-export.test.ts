import { describe, expect, it } from 'vitest';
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
  it('writes one titled section per issue', () => {
    const markdown = issuesToMarkdown([row, { ...row, title: 'Second' }]);

    expect(markdown.startsWith('## [Frequent N+1 query] users - GET /users\n\nThe same query runs 12 times in one request\n')).toBe(true);
    expect(markdown).toContain('```\n\n## Second\n\n');
  });
});

describe('issuesToCsv', () => {
  it('writes the header then one line per issue', () => {
    expect(issuesToCsv([row])).toBe(
      [
        'Title,Rule,Severity,Status,Count,Raised,Details,Subject',
        '[Frequent N+1 query] users - GET /users,Frequent N+1 query,High,To review,3,"1 Dec 2026, 10:00",The same query runs 12 times in one request,SELECT * FROM users WHERE id = ?',
      ].join('\r\n'),
    );
  });

  it('quotes cells with quotes or line breaks', () => {
    const [, line] = issuesToCsv([{ ...row, subject: 'SELECT "name"\nFROM users' }]).split('\r\n');

    expect(line.endsWith(',"SELECT ""name""\nFROM users"')).toBe(true);
  });

  it('neutralizes cells that a spreadsheet would run as a formula', () => {
    const [, line] = issuesToCsv([{ ...row, subject: '=HYPERLINK("x")' }]).split('\r\n');

    expect(line.endsWith(',"\'=HYPERLINK(""x"")"')).toBe(true);
  });
});
