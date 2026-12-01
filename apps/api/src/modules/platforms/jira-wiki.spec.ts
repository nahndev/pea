import { markdownToJiraWiki } from './jira-wiki';

describe('markdownToJiraWiki', () => {
  it('converts headings, bold, rules and code blocks', () => {
    const markdown = ['## Slow API', 'Too slow', '', '- **Rule:** Slow API', '', '**Subject**', '', '```', 'GET /api/users', '```', '', '---'].join('\n');

    expect(markdownToJiraWiki(markdown)).toBe(
      ['h2. Slow API', 'Too slow', '', '- *Rule:* Slow API', '', '*Subject*', '', '{noformat}', 'GET /api/users', '{noformat}', '', '----'].join('\n'),
    );
  });

  it('escapes link and macro syntax outside code', () => {
    expect(markdownToJiraWiki('[GET] {id} | x')).toBe('\\[GET\\] \\{id\\} \\| x');
  });

  it('keeps code as is', () => {
    expect(markdownToJiraWiki('```\nSELECT * FROM t WHERE a = [1] AND **b**\n```')).toBe('{noformat}\nSELECT * FROM t WHERE a = [1] AND **b**\n{noformat}');
  });
});
