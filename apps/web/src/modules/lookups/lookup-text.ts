import type { LookupView, SubjectView } from '@tomato/types';

/** `[context:<key>:<value>]` in a subject, e.g. `[context:tid:33c1…]` */
const CONTEXT_TOKEN_PATTERN = /\[context:([^:\]]+):([^\]]+)\]/g;

const displayKey = (key: string, value: string) => `${key}:${value}`;

export const toLookupDisplays = (lookups: LookupView[]): ReadonlyMap<string, string> =>
  new Map(lookups.map(({ key, value, display }) => [displayKey(key, value), display]));

/** Replaces each context token by the display of its lookup, keeps it when there is none */
export const resolveLookupText = (text: string, displays: ReadonlyMap<string, string>): string =>
  displays.size ? text.replace(CONTEXT_TOKEN_PATTERN, (token, key: string, value: string) => displays.get(displayKey(key, value)) ?? token) : text;

/** `[subject:<uuid>]` of a composite subject's part */
const SUBJECT_TOKEN_PATTERN = /\[subject:([0-9a-f-]{36})\]/g;

/** Description of a subject with each part token replaced by the part's description, then context tokens by their lookup */
export const resolveSubjectText = ({ description, parts = [] }: SubjectView, displays: ReadonlyMap<string, string>): string => {
  const partDescriptions = new Map(parts.map((part) => [part.uuid, part.description]));
  const text = parts.length ? description.replace(SUBJECT_TOKEN_PATTERN, (token, uuid: string) => partDescriptions.get(uuid) ?? token) : description;
  return resolveLookupText(text, displays);
};

const NO_DISPLAYS: ReadonlyMap<string, string> = new Map();

/** Description of a subject with its parts expanded and context tokens kept raw, for tooltips, copies and exports */
export const expandSubject = (subject: SubjectView): string => resolveSubjectText(subject, NO_DISPLAYS);
