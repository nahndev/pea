import { DimensionType } from '@tomato/constants';

export const DIMENSION_TYPE_LABEL: Record<DimensionType, string> = {
  [DimensionType.TENANT]: 'Tenant',
  [DimensionType.ACCOUNT]: 'Account',
};

export const DIMENSION_TYPE_ALL_LABEL: Record<DimensionType, string> = {
  [DimensionType.TENANT]: 'All tenants',
  [DimensionType.ACCOUNT]: 'All accounts',
};

export const ALL_TYPES = 'all';

export const DIMENSION_FIELD_ERRORS: Record<string, string> = {
  too_long: 'Must be at most 255 characters.',
  invalid: 'This value is not valid.',
};
