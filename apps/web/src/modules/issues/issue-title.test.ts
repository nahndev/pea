import { describe, expect, it } from 'vitest';
import { issueTitle } from './issue-title';

describe('issueTitle', () => {
  it('joins the rule, the subject name and its context', () => {
    expect(issueTitle('Frequent N+1 query', { name: 'SELECT users', qualifier: 'SELECT * FROM users WHERE id = ?' })).toBe(
      '[Frequent N+1 query] SELECT users - SELECT * FROM users WHERE id = ?',
    );
  });

  it('drops the dash without context', () => {
    expect(issueTitle('Slow API', { name: 'GET /api/cart', qualifier: '' })).toBe('[Slow API] GET /api/cart');
  });
});
