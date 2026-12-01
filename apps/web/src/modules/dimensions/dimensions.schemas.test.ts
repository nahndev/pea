import { describe, expect, it } from 'vitest';
import { dimensionAliasSchema, dimensionListParamsSchema } from './dimensions.schemas';

describe('dimensionAliasSchema', () => {
  it('trims the alias and clears it when empty', () => {
    expect(dimensionAliasSchema.parse({ alias: ' Acme ' })).toEqual({ alias: 'Acme' });
    expect(dimensionAliasSchema.parse({ alias: '  ' })).toEqual({ alias: null });
  });

  it('rejects a too long alias', () => {
    expect(dimensionAliasSchema.safeParse({ alias: 'a'.repeat(256) }).success).toBe(false);
  });
});

describe('dimensionListParamsSchema', () => {
  it('keeps a known type and drops an unknown one', () => {
    expect(dimensionListParamsSchema.parse({ page: '2', type: 'tid' })).toMatchObject({ page: 2, type: 'tid' });
    expect(dimensionListParamsSchema.parse({ type: 'sessionId' })).toMatchObject({ page: 1, type: undefined });
  });
});
