import type { SubjectView } from '@tomato/types';
import { describe, expect, it } from 'vitest';
import { expandSubject } from './subject';

describe('expandSubject', () => {
  const query: SubjectView = { uuid: '11111111-1111-5111-8111-111111111111', type: 'QUERY', description: 'SELECT 1', name: 'SELECT', qualifier: 'SELECT 1' };
  const endpoint: SubjectView = { uuid: '22222222-2222-5222-8222-222222222222', type: 'API', description: 'GET /api/users', name: 'GET /api/users', qualifier: '' };

  it('expands the parts of a composite subject', () => {
    const composite: SubjectView = {
      uuid: '33333333-3333-5333-8333-333333333333',
      type: 'COMPOSITE',
      description: `[subject:${query.uuid}] [subject:${endpoint.uuid}]`,
      name: 'SELECT · GET /api/users',
      qualifier: 'SELECT 1',
      parts: [query, endpoint],
    };
    expect(expandSubject(composite)).toBe('SELECT 1 GET /api/users');
  });

  it('keeps the description of a subject without parts', () => {
    expect(expandSubject(endpoint)).toBe('GET /api/users');
  });
});
