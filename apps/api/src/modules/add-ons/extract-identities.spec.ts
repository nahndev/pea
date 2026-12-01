import { extractIdentities } from './extract-identities';

describe('extractIdentities', () => {
  const tid = '33c1bde5-2fab-4c17-9689-8556bf4058e7';

  it('keeps the known types with an opaque id', () => {
    expect(extractIdentities({ tid, aid: 42, sessionId: tid, username: 'someone@example.com' })).toEqual({ tid, aid: '42' });
  });

  it('drops values that are not ids', () => {
    expect(extractIdentities({ tid: 'someone@example.com', aid: '172.69.166.112' })).toBeUndefined();
    expect(extractIdentities({ tid: 1.5 }, [], null, 'x')).toBeUndefined();
  });

  it('takes the first source with a valid id', () => {
    expect(extractIdentities({ tid: 'Acme' }, { tid })).toEqual({ tid });
  });
});
