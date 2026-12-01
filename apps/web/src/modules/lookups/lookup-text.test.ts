import { describe, expect, it } from 'vitest';
import { resolveLookupText, toLookupDisplays } from './lookup-text';

const at = '2026-12-01T00:00:00.000Z';
const displays = toLookupDisplays([
  { id: '1', type: 'tid', value: '12121212121', display: 'Acme', createdAt: at, updatedAt: at },
  { id: '2', type: 'aid', value: '12121212121', display: 'Someone', createdAt: at, updatedAt: at },
]);

describe('resolveLookupText', () => {
  it('replaces a dimension token by the display of its type and value', () => {
    expect(resolveLookupText('P95 duration · [dimension:tid:12121212121]', displays)).toBe('P95 duration · Acme');
  });

  it('keeps a token without lookup and other text', () => {
    expect(resolveLookupText('[dimension:tid:404] [page-load][route] /agenda', displays)).toBe('[dimension:tid:404] [page-load][route] /agenda');
  });

  it('replaces every token', () => {
    expect(resolveLookupText('[dimension:tid:12121212121] / [dimension:aid:12121212121]', displays)).toBe('Acme / Someone');
  });
});
