import { describe, expect, it } from 'vitest';
import { identityText } from './identities';

describe('identityText', () => {
  it('shows the alias, else the type and the id', () => {
    expect(identityText({ type: 'tid', value: '42', alias: 'Acme' })).toBe('Acme');
    expect(identityText({ type: 'tid', value: '42', alias: null })).toBe('tid:42');
  });
});
