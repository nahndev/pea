import type { IdentityType } from '@tomato/constants';

/** One id seen in the logs */
export interface IdentityView {
  id: string;
  type: IdentityType;
  value: string;
  /** Shown instead of the value */
  alias: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
}
