import { describe, expect, it } from 'vitest';
import { issueDetails } from './issue-details';

describe('issueDetails', () => {
  it('lists the detail, the card fields and the subject', () => {
    expect(
      issueDetails({
        detail: 'The same query runs 12 times in one request',
        rule: 'Frequent N+1 query',
        severity: 'High',
        status: 'To review',
        count: 3,
        raised: '1 Dec 2026, 10:00',
        subject: 'SELECT * FROM users WHERE id = ?',
        dimensions: '',
      }),
    ).toBe(
      [
        'The same query runs 12 times in one request',
        '',
        '- **Rule:** Frequent N+1 query',
        '- **Severity:** High',
        '- **Status:** To review',
        '- **Count:** 3',
        '- **Raised:** 1 Dec 2026, 10:00',
        '',
        '**Subject**',
        '',
        '```',
        'SELECT * FROM users WHERE id = ?',
        '```',
      ].join('\n'),
    );
  });

  it('lists the dimensions after the card fields when there are some', () => {
    const details = issueDetails({
      detail: 'Slow',
      rule: 'Slow route',
      severity: 'High',
      status: 'To review',
      count: 1,
      raised: '1 Dec 2026, 10:00',
      subject: 'GET /api/agenda',
      dimensions: '[dimension:tid:42]×12',
    });
    expect(details).toContain('- **Raised:** 1 Dec 2026, 10:00\n- **Dimensions:** [dimension:tid:42]×12\n');
  });
});
