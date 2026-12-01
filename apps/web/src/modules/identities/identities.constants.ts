import { IdentityType } from '@tomato/constants';

export const IDENTITY_TYPE_LABEL: Record<IdentityType, string> = {
  [IdentityType.TENANT]: 'Tenant',
  [IdentityType.ACCOUNT]: 'Account',
};


export const ALL_TYPES = 'all';

export const IDENTITY_FIELD_ERRORS: Record<string, string> = {
  too_long: 'Must be at most 255 characters.',
  invalid: 'This value is not valid.',
};
