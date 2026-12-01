import { IDENTITY_VALUE_PATTERN, IdentityType } from '@tomato/constants';

/** `identities` of a converted line: only known types with an opaque id */
export type LineIdentities = Partial<Record<IdentityType, string>>;

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;

const asId = (value: unknown): string | undefined => {
  const id = typeof value === 'number' && Number.isSafeInteger(value) ? String(value) : typeof value === 'string' ? value.trim() : undefined;
  return id && IDENTITY_VALUE_PATTERN.test(id) ? id : undefined;
};

/** Ids of the identity types found in `sources` (first one wins); anything else, e.g. emails or IPs, is dropped */
export const extractIdentities = (...sources: unknown[]): LineIdentities | undefined => {
  const identities: LineIdentities = {};
  for (const type of Object.values(IdentityType)) {
    const id = sources.map((source) => asId(asRecord(source)?.[type])).find(Boolean);
    if (id) identities[type] = id;
  }
  return Object.keys(identities).length ? identities : undefined;
};
