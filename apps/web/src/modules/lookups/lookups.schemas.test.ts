import { describe, expect, it } from 'vitest';
import { lookupSchema } from './lookups.schemas';

const tid = '33c1bde5-2fab-4c17-9689-8556bf4058e7';

const messages = (input: unknown) => {
  const result = lookupSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map(({ path, message }) => `${path.join('.')}:${message}`);
};

describe('lookupSchema', () => {
  it('trims the value and the display', () => {
    expect(lookupSchema.parse({ type: 'tid', value: ` ${tid} `, display: ' Acme ' })).toEqual({ type: 'tid', value: tid, display: 'Acme' });
  });

  it('requires the value and the display', () => {
    expect(messages({ type: 'tid', value: ' ', display: '' })).toEqual(['value:required', 'display:required']);
  });

  it('accepts only a dimension type and an opaque id', () => {
    expect(messages({ type: 'sessionId', value: tid, display: 'A' })).toEqual(['type:invalid']);
    expect(messages({ type: 'aid', value: 'someone@example.com', display: 'A' })).toEqual(['value:invalid_value']);
    expect(messages({ type: 'aid', value: '42', display: 'A' })).toEqual([]);
  });
});
