import { SPEED_TEST_LIVE_WINDOW_MS, SPEED_TEST_WARMUP_MS } from './network.constants';

/** Bytes received so far at a time (ms), in time order */
export type SpeedTestSample = [time: number, bytes: number];

const bytesAt = (samples: SpeedTestSample[], time: number) => {
  for (let index = samples.length - 1; index >= 0; index--) if (samples[index][0] <= time) return samples[index][1];
  return 0;
};

const perSecond = (bytes: number, ms: number) => (ms > 0 ? Math.round((bytes * 1000) / ms) : 0);

/** Leaves out the connection ramp-up: the first 2 s of the transfer, at most its first half */
export function steadyBytesPerSecond(samples: SpeedTestSample[], endedAt: number): number {
  if (samples.length === 0) return 0;
  const [firstByteAt] = samples[0];
  const from = firstByteAt + Math.min(SPEED_TEST_WARMUP_MS, (endedAt - firstByteAt) / 2);
  const bytes = samples[samples.length - 1][1] - bytesAt(samples, from);
  return perSecond(bytes, endedAt - from);
}

/** Speed over the last second, for the live progress */
export function recentBytesPerSecond(samples: SpeedTestSample[], now: number): number {
  if (samples.length === 0) return 0;
  const from = Math.max(samples[0][0], now - SPEED_TEST_LIVE_WINDOW_MS);
  return perSecond(samples[samples.length - 1][1] - bytesAt(samples, from), now - from);
}
