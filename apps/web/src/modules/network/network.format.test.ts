import { describe, expect, it } from 'vitest';
import { formatMbps } from './network.format';

describe('formatMbps', () => {
  it('converts bytes per second to megabits', () => {
    expect(formatMbps(12_500_000)).toBe('100 Mbps');
    expect(formatMbps(1_234_567)).toBe('9.9 Mbps');
  });
});
