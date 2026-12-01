import { SubjectType } from '@tomato/constants';
import type { SubjectView } from '@tomato/types';

/** `[subject:<uuid>]` of a composite subject's part */
const SUBJECT_TOKEN_PATTERN = /\[subject:([0-9a-f-]{36})\]/g;

/**
 * Text of a subject: a dimension subject as its alias (else `<type>:<value>`), a composite one with each part token
 * replaced by the part's text
 */
export const expandSubject = (subject: SubjectView): string => {
  const { type, description, name, qualifier, alias, parts = [] } = subject;
  if (type === SubjectType.DIMENSION) return alias ?? `${qualifier}:${name}`;
  if (!parts.length) return description;
  const partTexts = new Map(parts.map((part) => [part.uuid, expandSubject(part)]));
  return description.replace(SUBJECT_TOKEN_PATTERN, (token, uuid: string) => partTexts.get(uuid) ?? token);
};
