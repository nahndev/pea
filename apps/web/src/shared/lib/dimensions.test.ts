import { describe, expect, it } from 'vitest';
import { dimensionParam, dimensionsText, dimensionToken } from './dimensions';

const tid = '33c1bde5-2fab-4c17-9689-8556bf4058e7';

describe('dimensions', () => {
  it('writes a dimension value as a token', () => {
    expect(dimensionToken({ type: 'tid', value: tid })).toBe(`[dimension:tid:${tid}]`);
    expect(dimensionsText([{ type: 'tid', value: tid, count: 12 }, { type: 'aid', value: '42', count: 3 }])).toBe(`[dimension:tid:${tid}]×12, [dimension:aid:42]×3`);
  });

  it('keeps only valid dimension filters, once', () => {
    expect(dimensionParam.parse(`tid:${tid}`)).toEqual([`tid:${tid}`]);
    expect(dimensionParam.parse([`tid:${tid}`, `tid:${tid}`, 'aid:42', 'sessionId:42', 'tid:someone@example.com', '42'])).toEqual([`tid:${tid}`, 'aid:42']);
    expect(dimensionParam.parse(undefined)).toEqual([]);
  });
});
