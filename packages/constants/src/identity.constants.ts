/** Ids kept from log lines as identities; anything else is dropped */
export const IdentityType = {
  TENANT: 'tid',
  ACCOUNT: 'aid',
} as const;

export type IdentityType = (typeof IdentityType)[keyof typeof IdentityType];

/** A uuid or a numeric id: a value that identifies nothing by itself */
export const IDENTITY_VALUE_PATTERN = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9]{1,20})$/i;

export const MAX_IDENTITY_ALIAS_LENGTH = 255;
