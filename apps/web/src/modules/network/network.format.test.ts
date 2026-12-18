import { describe, expect, it } from 'vitest';
import { formatMbps, speedOf } from './network.format';

describe('formatMbps', () => {
  it('converts bytes per second to megabits', () => {
    expect(formatMbps(12_500_000)).toBe('100 Mbps');
    expect(formatMbps(1_234_567)).toBe('9.9 Mbps');
  });
});

describe('speedOf', () => {
  it('prefers the steady speed and falls back to the average', () => {
    expect(speedOf({ steadyBytesPerSecond: 12, bytesPerSecond: 10 })).toBe(12);
    expect(speedOf({ steadyBytesPerSecond: null, bytesPerSecond: 10 })).toBe(10);
  });
});
