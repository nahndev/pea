import { recentBytesPerSecond, steadyBytesPerSecond, type SpeedTestSample } from './speed-test.measure';

/** 1 MB/s for the first 2 s after the first byte at 1 s, then 10 MB/s */
const MB = 1_000_000;
const samples: SpeedTestSample[] = [
  [1000, 0],
  [2000, 1 * MB],
  [3000, 2 * MB],
  [4000, 12 * MB],
  [5000, 22 * MB],
];

describe('steadyBytesPerSecond', () => {
  it('leaves out the first 2 s of the transfer', () => {
    expect(steadyBytesPerSecond(samples, 5000)).toBe(10 * MB);
  });

  it('keeps at least the second half of a short transfer', () => {
    expect(steadyBytesPerSecond(samples.slice(0, 3), 3000)).toBe(1 * MB);
  });

  it('is 0 without data', () => {
    expect(steadyBytesPerSecond([], 5000)).toBe(0);
  });
});

describe('recentBytesPerSecond', () => {
  it('measures the last second', () => {
    expect(recentBytesPerSecond(samples, 5000)).toBe(10 * MB);
    expect(recentBytesPerSecond(samples.slice(0, 2), 2000)).toBe(1 * MB);
  });
});
