import { NetworkLocation } from '@tomato/constants';

/** 100 MB test files, read only up to the asked size */
export const SPEED_TEST_URLS: Record<NetworkLocation, string> = {
  [NetworkLocation.HETZNER_NUREMBERG]: 'https://nbg1-speed.hetzner.com/100MB.bin',
  [NetworkLocation.OVH_FRANCE]: 'https://proof.ovh.net/files/100Mb.dat',
};

export const BYTES_PER_MB = 1024 * 1024;

export const SPEED_TEST_TIMEOUT_MS = 120_000;
