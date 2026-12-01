import { dimensionToken } from './dimensions';

describe('dimensionToken', () => {
  it('writes a dimension value as a token', () => {
    expect(dimensionToken({ type: 'tid', value: '42' })).toBe('[dimension:tid:42]');
  });
});
