import { identityToken } from './identities';

describe('identityToken', () => {
  it('writes an identity value as a token', () => {
    expect(identityToken({ type: 'tid', value: '42' })).toBe('[identity:tid:42]');
  });
});
