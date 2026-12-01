import { describe, expect, it } from 'vitest';
import { issueListParamsSchema } from './issues.schemas';

describe('issueListParamsSchema', () => {
  it('defaults to the first page without filters', () => {
    expect(issueListParamsSchema.parse({})).toEqual({ page: 1, status: undefined, ruleType: undefined, dimension: [] });
  });

  it('accepts valid filters', () => {
    expect(issueListParamsSchema.parse({ page: '3', status: 'PLANNING', severity: 'HIGH', ruleType: 'P90_FAILURE' })).toEqual({
      page: 3,
      status: 'PLANNING',
      severity: 'HIGH',
      ruleType: 'P90_FAILURE',
      dimension: [],
    });
  });

  it('drops invalid values instead of throwing', () => {
    expect(issueListParamsSchema.parse({ page: '-2', status: 'NOPE', severity: 'NOPE', ruleType: ['a', 'b'], dimension: ['tid:x', '0193f1e2-7a3b-7c4d-8e5f-0123456789ab'] })).toEqual({
      page: 1,
      status: undefined,
      severity: undefined,
      ruleType: undefined,
      dimension: ['0193f1e2-7a3b-7c4d-8e5f-0123456789ab'],
    });
  });
});
