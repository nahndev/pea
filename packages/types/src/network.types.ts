import type { ErrorCode, NetworkLocation, SpeedTestEventType } from '@tomato/constants';
import type { UserSummary } from './user.types';

/** Like `curl -w "%{speed_download}"`: bytes over the whole download; no measures when it failed */
export interface SpeedTestResultView {
  location: NetworkLocation;
  url: string;
  /** Data center that answered, e.g. the Cloudflare one (`HKG`) */
  server: string | null;
  bytes: number | null;
  /** Until the response headers */
  latencyMs: number | null;
  durationMs: number | null;
  bytesPerSecond: number | null;
  /** Without the connection ramp-up: closer to the line speed; `null` on runs saved before it */
  steadyBytesPerSecond: number | null;
  errorCode: ErrorCode | null;
  testedAt: string;
}

/** One `Run test`, its locations measured one after another */
export interface SpeedTestRunView {
  id: string;
  sizeMb: number;
  user: UserSummary | null;
  createdAt: string;
  /** Still measuring; a run that stopped early (API restart) is not running and lacks results */
  isRunning: boolean;
  /** Tested by the run, in test order */
  locations: NetworkLocation[];
  results: SpeedTestResultView[];
}

/** `data` of the SSE `GET /network/speed-test-runs/:id/events` */
export type SpeedTestEvent =
  | { type: typeof SpeedTestEventType.START; location: NetworkLocation }
  /** A few times a second while downloading; `bytesPerSecond` over the last second */
  | { type: typeof SpeedTestEventType.PROGRESS; location: NetworkLocation; bytes: number; totalBytes: number; elapsedMs: number; bytesPerSecond: number }
  | { type: typeof SpeedTestEventType.RESULT; result: SpeedTestResultView }
  | { type: typeof SpeedTestEventType.DONE };
