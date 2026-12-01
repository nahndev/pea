import { DimensionType } from '@tomato/constants';

export const LOOKUP_FIELD_ERRORS: Record<string, string> = {
  required: 'This field is required.',
  too_long: 'This value is too long.',
  invalid_value: 'Use the id as found in the logs: a uuid or a number.',
  invalid: 'This value is not valid.',
};

export const DIMENSION_TYPE_LABEL: Record<DimensionType, string> = {
  [DimensionType.TENANT]: 'Tenant',
  [DimensionType.ACCOUNT]: 'Account',
};

export const DIMENSION_TYPE_ALL_LABEL: Record<DimensionType, string> = {
  [DimensionType.TENANT]: 'All tenants',
  [DimensionType.ACCOUNT]: 'All accounts',
};
