import { NetworkLocation } from '@tomato/constants';

/** Cloudflare refuses 100,000,000 bytes or more */
export const CLOUDFLARE_MAX_BYTES = 99_999_999;

/** File of each location for `bytes`; Hetzner and OVH serve 100 MB files, read only up to the size */
export const SPEED_TEST_URLS: Record<NetworkLocation, (bytes: number) => string> = {
  [NetworkLocation.HETZNER_NUREMBERG]: () => 'https://nbg1-speed.hetzner.com/100MB.bin',
  [NetworkLocation.OVH_FRANCE]: () => 'https://proof.ovh.net/files/100Mb.dat',
  [NetworkLocation.CLOUDFLARE]: (bytes) => `https://speed.cloudflare.com/__down?bytes=${Math.min(bytes, CLOUDFLARE_MAX_BYTES)}`,
};

/** `CF-RAY` ends with the Cloudflare data center, e.g. `8f2…-HKG` */
export const CF_RAY_HEADER = 'cf-ray';

export const BYTES_PER_MB = 1024 * 1024;

export const SPEED_TEST_TIMEOUT_MS = 120_000;

export const SPEED_TEST_PROGRESS_INTERVAL_MS = 250;

/** Connection ramp-up left out of the steady speed */
export const SPEED_TEST_WARMUP_MS = 2000;

/** Window of the live speed */
export const SPEED_TEST_LIVE_WINDOW_MS = 1000;
