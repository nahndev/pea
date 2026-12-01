import type { SubjectView } from '@tomato/types';

/** `[subject:<uuid>]` of a composite subject's part */
const SUBJECT_TOKEN_PATTERN = /\[subject:([0-9a-f-]{36})\]/g;

/** Description of a subject with each part token replaced by the part's description */
export const expandSubject = ({ description, parts = [] }: SubjectView): string => {
  if (!parts.length) return description;
  const partDescriptions = new Map(parts.map((part) => [part.uuid, part.description]));
  return description.replace(SUBJECT_TOKEN_PATTERN, (token, uuid: string) => partDescriptions.get(uuid) ?? token);
};
