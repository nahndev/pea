/** Servers the speed test downloads from */
export const NetworkLocation = {
  HETZNER_NUREMBERG: 'hetzner-nuremberg',
  OVH_FRANCE: 'ovh-france',
  CLOUDFLARE: 'cloudflare',
} as const;

export type NetworkLocation = (typeof NetworkLocation)[keyof typeof NetworkLocation];

/** MB read from each test file, at most the file size (100 MB) */
export const SPEED_TEST_SIZES_MB = [10, 25, 50, 100] as const;

export type SpeedTestSizeMb = (typeof SPEED_TEST_SIZES_MB)[number];

/** Events of a running speed test, sent as SSE */
export const SpeedTestEventType = {
  START: 'start',
  PROGRESS: 'progress',
  RESULT: 'result',
  DONE: 'done',
} as const;

export type SpeedTestEventType = (typeof SpeedTestEventType)[keyof typeof SpeedTestEventType];

/** Same as `curl` on the whole file; smaller sizes read lower, the connection ramp-up weighs more */
export const DEFAULT_SPEED_TEST_SIZE_MB: SpeedTestSizeMb = 100;
