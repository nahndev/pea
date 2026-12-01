import type { DimensionValue } from '@tomato/types';
import { describe, expect, it } from 'vitest';
import { dimensionParam, dimensionsText, groupDimensions, shortDimensionValue } from './dimensions';

const tid = '33c1bde5-2fab-4c17-9689-8556bf4058e7';
const value = (overrides: Partial<DimensionValue>): DimensionValue => ({ id: tid, type: 'tid', value: tid, alias: null, count: 1, ...overrides });

describe('dimensions', () => {
  it('writes dimension values with their alias, else type and id', () => {
    expect(dimensionsText([value({ alias: 'Acme', count: 12 }), value({ type: 'aid', value: '42', count: 3 })])).toBe('Acme×12, aid:42×3');
  });

  it('keeps only dimension ids, once', () => {
    expect(dimensionParam.parse(tid)).toEqual([tid]);
    expect(dimensionParam.parse([tid, tid, 'tid:42', '42'])).toEqual([tid]);
    expect(dimensionParam.parse(undefined)).toEqual([]);
  });

  it('shortens a uuid but not a numeric id', () => {
    expect(shortDimensionValue(tid)).toBe('33c1bde5…');
    expect(shortDimensionValue('42')).toBe('42');
  });

  it('groups values by type, tenants first, most frequent first', () => {
    const account = value({ type: 'aid', value: '42', count: 4 });
    const quiet = value({ value: '1', count: 2 });
    const busy = value({ value: '2', count: 9 });
    expect(groupDimensions([account, quiet, busy])).toEqual([
      ['tid', [busy, quiet]],
      ['aid', [account]],
    ]);
  });
});
