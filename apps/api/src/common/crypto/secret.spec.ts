import { decryptSecret, encryptSecret, toSecretKey } from './secret';

describe('secret', () => {
  const key = toSecretKey('a-secret-key-of-at-least-32-characters');

  it('decrypts what it encrypted', () => {
    expect(decryptSecret(encryptSecret('jira-token', key), key)).toBe('jira-token');
  });

  it('uses a new iv every time', () => {
    expect(encryptSecret('same', key)).not.toBe(encryptSecret('same', key));
  });

  it('rejects another key', () => {
    expect(() => decryptSecret(encryptSecret('jira-token', key), toSecretKey('another-secret-key-of-32-characters'))).toThrow();
  });
});
