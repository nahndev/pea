import type { IdentityView } from '@tomato/types';

/** Alias of an identity, else `<type>:<value>` */
export const identityText = ({ type, value, alias }: Pick<IdentityView, 'type' | 'value' | 'alias'>): string => alias ?? `${type}:${value}`;
