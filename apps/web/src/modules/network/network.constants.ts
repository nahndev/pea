import { NetworkLocation } from '@tomato/constants';

/** In test order */
export const NETWORK_LOCATIONS: NetworkLocation[] = [NetworkLocation.HETZNER_NUREMBERG, NetworkLocation.OVH_FRANCE];

export const NETWORK_LOCATION_INFO: Record<NetworkLocation, { provider: string; city: string; country: string; host: string }> = {
  [NetworkLocation.HETZNER_NUREMBERG]: { provider: 'Hetzner', city: 'Nuremberg', country: 'Germany', host: 'nbg1-speed.hetzner.com' },
  [NetworkLocation.OVH_FRANCE]: { provider: 'OVHcloud', city: 'Roubaix', country: 'France', host: 'proof.ovh.net' },
};
