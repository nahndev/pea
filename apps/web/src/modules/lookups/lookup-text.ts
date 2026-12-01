import type { LookupView } from '@tomato/types';

/** `[context:<key>:<value>]` in a subject, e.g. `[context:tid:33c1…]` */
const CONTEXT_TOKEN_PATTERN = /\[context:([^:\]]+):([^\]]+)\]/g;

const displayKey = (key: string, value: string) => `${key}:${value}`;

export const toLookupDisplays = (lookups: LookupView[]): ReadonlyMap<string, string> =>
  new Map(lookups.map(({ key, value, display }) => [displayKey(key, value), display]));

/** Replaces each context token by the display of its lookup, keeps it when there is none */
export const resolveLookupText = (text: string, displays: ReadonlyMap<string, string>): string =>
  displays.size ? text.replace(CONTEXT_TOKEN_PATTERN, (token, key: string, value: string) => displays.get(displayKey(key, value)) ?? token) : text;
