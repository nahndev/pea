/** Servers the speed test downloads from */
export const NetworkLocation = {
  HETZNER_NUREMBERG: 'hetzner-nuremberg',
  OVH_FRANCE: 'ovh-france',
} as const;

export type NetworkLocation = (typeof NetworkLocation)[keyof typeof NetworkLocation];

/** MB read from each test file, at most the file size (100 MB) */
export const SPEED_TEST_SIZES_MB = [10, 25, 50, 100] as const;

export type SpeedTestSizeMb = (typeof SPEED_TEST_SIZES_MB)[number];

export const DEFAULT_SPEED_TEST_SIZE_MB: SpeedTestSizeMb = 10;
