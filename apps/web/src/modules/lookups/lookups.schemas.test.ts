import { describe, expect, it } from 'vitest';
import { lookupSchema } from './lookups.schemas';

const messages = (input: unknown) => {
  const result = lookupSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map(({ path, message }) => `${path.join('.')}:${message}`);
};

describe('lookupSchema', () => {
  it('trims every field', () => {
    expect(lookupSchema.parse({ key: ' tid ', value: ' 33c1 ', display: ' Acme ' })).toEqual({ key: 'tid', value: '33c1', display: 'Acme' });
  });

  it('requires every field', () => {
    expect(messages({ key: '', value: ' ', display: '' })).toEqual(['key:required', 'value:required', 'display:required']);
  });

  it('rejects a key with a colon or a space', () => {
    expect(messages({ key: 'context:tid', value: '1', display: 'A' })).toEqual(['key:invalid_key']);
    expect(messages({ key: 'tenant id', value: '1', display: 'A' })).toEqual(['key:invalid_key']);
  });
});
