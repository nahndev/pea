import { describe, expect, it } from 'vitest';
import { identityAliasSchema, identityListParamsSchema } from './identities.schemas';

describe('identityAliasSchema', () => {
  it('trims the alias and clears it when empty', () => {
    expect(identityAliasSchema.parse({ alias: ' Acme ' })).toEqual({ alias: 'Acme' });
    expect(identityAliasSchema.parse({ alias: '  ' })).toEqual({ alias: null });
  });

  it('rejects a too long alias', () => {
    expect(identityAliasSchema.safeParse({ alias: 'a'.repeat(256) }).success).toBe(false);
  });
});

describe('identityListParamsSchema', () => {
  it('keeps a known type and drops an unknown one', () => {
    expect(identityListParamsSchema.parse({ page: '2', type: 'tid' })).toMatchObject({ page: 2, type: 'tid' });
    expect(identityListParamsSchema.parse({ type: 'sessionId' })).toMatchObject({ page: 1, type: undefined });
  });
});
