import type { NetworkLocation } from '@tomato/constants';

/** Like `curl -w "%{speed_download}"`: bytes over the whole download */
export interface SpeedTestResult {
  location: NetworkLocation;
  url: string;
  bytes: number;
  /** Until the response headers */
  latencyMs: number;
  durationMs: number;
  bytesPerSecond: number;
  testedAt: string;
}
