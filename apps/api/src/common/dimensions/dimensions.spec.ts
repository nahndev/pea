import { DimensionType } from '@tomato/constants';
import { parseDimensions, toDimensionsJson } from './dimensions';

describe('dimensions', () => {
  const tenant = { type: DimensionType.TENANT, value: '33c1bde5-2fab-4c17-9689-8556bf4058e7', count: 12, measure: 4210 };

  it('stores a measure only when there is one', () => {
    expect(toDimensionsJson([tenant, { type: DimensionType.ACCOUNT, value: '42', count: 1 }])).toEqual([tenant, { type: 'aid', value: '42', count: 1 }]);
    expect(toDimensionsJson()).toEqual([]);
  });

  it('reads back only valid dimension values', () => {
    expect(parseDimensions([tenant, { type: 'email', value: 'a@b.c', count: 1 }, { type: 'tid', value: 'someone@example.com', count: 1 }, 'x'])).toEqual([tenant]);
    expect(parseDimensions({})).toEqual([]);
  });
});
