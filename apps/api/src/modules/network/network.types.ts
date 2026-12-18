import type { Prisma } from '../../generated/client';

export type SpeedTestRunWithResults = Prisma.SpeedTestRunGetPayload<{ include: { user: { select: { id: true; name: true; username: true } }; results: true } }>;

/** Download so far, sent a few times a second */
export interface SpeedTestProgress {
  bytes: number;
  totalBytes: number;
  elapsedMs: number;
  bytesPerSecond: number;
}

/** What a download measured; `errorCode` alone when it failed */
export interface SpeedTestMeasure {
  server: string | null;
  bytes: number | null;
  latencyMs: number | null;
  durationMs: number | null;
  bytesPerSecond: number | null;
  steadyBytesPerSecond: number | null;
  errorCode: string | null;
}
