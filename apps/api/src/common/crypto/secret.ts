import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const CIPHER = 'aes-256-gcm';
const IV_BYTES = 12;

/** 32-byte key from any secret */
export const toSecretKey = (secret: string): Buffer => createHash('sha256').update(secret).digest();

/** `iv.tag.data`, each base64 */
export function encryptSecret(text: string, key: Buffer): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(CIPHER, key, iv);
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((part) => part.toString('base64')).join('.');
}

/** Throws when the key differs or the value was altered */
export function decryptSecret(encrypted: string, key: Buffer): string {
  const [iv, tag, data] = encrypted.split('.').map((part) => Buffer.from(part, 'base64'));
  const decipher = createDecipheriv(CIPHER, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}
