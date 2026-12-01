import { extractDimensions } from './extract-dimensions';

describe('extractDimensions', () => {
  const tid = '33c1bde5-2fab-4c17-9689-8556bf4058e7';

  it('keeps the known types with an opaque id', () => {
    expect(extractDimensions({ tid, aid: 42, sessionId: tid, username: 'someone@example.com' })).toEqual({ tid, aid: '42' });
  });

  it('drops values that are not ids', () => {
    expect(extractDimensions({ tid: 'someone@example.com', aid: '172.69.166.112' })).toBeUndefined();
    expect(extractDimensions({ tid: 1.5 }, [], null, 'x')).toBeUndefined();
  });

  it('takes the first source with a valid id', () => {
    expect(extractDimensions({ tid: 'Acme' }, { tid })).toEqual({ tid });
  });
});
