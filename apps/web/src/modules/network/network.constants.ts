import { NetworkLocation } from '@tomato/constants';

/** In test order, as the API runs them */
export const NETWORK_LOCATIONS = Object.values(NetworkLocation);

export const NETWORK_LOCATION_INFO: Record<NetworkLocation, { provider: string; place: string; host: string }> = {
  [NetworkLocation.HETZNER_NUREMBERG]: { provider: 'Hetzner', place: 'Nuremberg, Germany', host: 'nbg1-speed.hetzner.com' },
  [NetworkLocation.OVH_FRANCE]: { provider: 'OVHcloud', place: 'Roubaix, France', host: 'proof.ovh.net' },
  [NetworkLocation.CLOUDFLARE]: { provider: 'Cloudflare', place: 'Nearest data center', host: 'speed.cloudflare.com' },
};
