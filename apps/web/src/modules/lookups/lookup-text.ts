import type { LookupView } from '@tomato/types';

/** `[dimension:<type>:<value>]`, e.g. `[dimension:tid:33c1…]` */
const DIMENSION_TOKEN_PATTERN = /\[dimension:([^:\]]+):([^\]]+)\]/g;

export const lookupKey = (type: string, value: string) => `${type}:${value}`;

export const toLookupDisplays = (lookups: LookupView[]): ReadonlyMap<string, string> =>
  new Map(lookups.map(({ type, value, display }) => [lookupKey(type, value), display]));

/** Replaces each dimension token by the display of its lookup, keeps it when there is none */
export const resolveLookupText = (text: string, displays: ReadonlyMap<string, string>): string =>
  displays.size ? text.replace(DIMENSION_TOKEN_PATTERN, (token, type: string, value: string) => displays.get(lookupKey(type, value)) ?? token) : text;
