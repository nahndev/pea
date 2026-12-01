import { createHash } from 'node:crypto';
import { SubjectType } from '@tomato/constants';
import type { SubjectView } from '@tomato/types';
import type { Prisma, Subject } from '../../generated/client';
import {
  CONTEXT_DESCRIPTION_PATTERN,
  DEFAULT_SUBJECT_DESCRIPTION,
  MAX_SUBJECT_SUMMARY_LENGTH,
  PAGE_DESCRIPTION_PATTERN,
  QUERY_TABLE_KEYWORD,
  SUBJECT_UUID_NAMESPACE,
} from './subjects.constants';

/** Short name and context of a subject, for titles */
export interface SubjectSummary {
  name: string;
  context: string;
}

export interface SubjectSource extends SubjectSummary {
  type: SubjectType;
  uuid: string;
  description: string;
  /** Parts of a `COMPOSITE` subject, in order */
  parts?: SubjectSource[];
}

type SubjectFields = Pick<Subject, 'uuid' | 'type' | 'description' | 'name' | 'context'>;

export type SubjectRecord = SubjectFields & { parts?: { part: SubjectFields }[] };

const SUBJECT_FIELDS = { uuid: true, type: true, description: true, name: true, context: true } satisfies Prisma.SubjectSelect;

/** Subject with its parts, for `toSubjectView` */
export const SUBJECT_SELECT = {
  ...SUBJECT_FIELDS,
  parts: { orderBy: { position: 'asc' }, select: { part: { select: SUBJECT_FIELDS } } },
} satisfies Prisma.SubjectSelect;

const uuidV5 = (name: string, namespace: string): string => {
  const bytes = createHash('sha1')
    .update(Buffer.from(namespace.replaceAll('-', ''), 'hex'))
    .update(name)
    .digest()
    .subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

const truncate = (text: string): string =>
  text.length > MAX_SUBJECT_SUMMARY_LENGTH ? `${text.slice(0, MAX_SUBJECT_SUMMARY_LENGTH - 1).trimEnd()}…` : text;

const summarizePage = (description: string): SubjectSummary => {
  const match = PAGE_DESCRIPTION_PATTERN.exec(description);
  return match ? { name: match[2], context: match[1] } : { name: description, context: '' };
};

/** The value, with its key as context */
const summarizeContext = (description: string): SubjectSummary => {
  const match = CONTEXT_DESCRIPTION_PATTERN.exec(description);
  return match ? { name: match[2], context: match[1] } : { name: description, context: '' };
};

/** `<VERB> <table>` and the statement itself */
const summarizeQuery = (description: string): SubjectSummary => {
  const words = description.split(' ');
  const verb = words[0]?.toUpperCase() ?? '';
  const keyword = QUERY_TABLE_KEYWORD[verb];
  const index = keyword ? words.findIndex((word) => word.toUpperCase() === keyword) : -1;
  const table = index >= 0 ? words[index + 1]?.replace(/[`"[\]();,]/g, '') : undefined;
  return { name: table ? `${verb} ${table}` : verb, context: description };
};

export const summarizeSubject = (type: SubjectType, description: string): SubjectSummary => {
  if (type === SubjectType.PAGE) return summarizePage(description);
  if (type === SubjectType.QUERY) return summarizeQuery(description);
  if (type === SubjectType.CONTEXT) return summarizeContext(description);
  return { name: description, context: '' };
};

export const createSubject = (
  type: SubjectType,
  description: string,
  summary: SubjectSummary = summarizeSubject(type, description),
): SubjectSource => ({
  type,
  uuid: uuidV5(`${type}:${description}`, SUBJECT_UUID_NAMESPACE),
  description,
  name: truncate(summary.name || description),
  context: truncate(summary.context),
});

/** `[context:<key>:<value>]` */
export const createContextSubject = (key: string, value: string): SubjectSource => createSubject(SubjectType.CONTEXT, `[context:${key}:${value}]`);

/** Refers to a subject inside another one's description */
export const subjectToken = (uuid: string): string => `[subject:${uuid}]`;

/** `[subject:<uuid>] [subject:<uuid>]…`, named after its parts */
export const createCompositeSubject = (parts: SubjectSource[]): SubjectSource => ({
  ...createSubject(SubjectType.COMPOSITE, parts.map(({ uuid }) => subjectToken(uuid)).join(' '), {
    name: parts.map(({ name }) => name).join(' · '),
    context: parts
      .map(({ context }) => context)
      .filter(Boolean)
      .join(' · '),
  }),
  parts,
});

/** Uuids a subject filter matches: the subject and its parts */
export const subjectUuids = ({ uuid, parts = [] }: Pick<SubjectSource, 'uuid' | 'parts'>): string[] => [uuid, ...parts.map((part) => part.uuid)];

/** Error type and location come from the log: they can't be split back from the group */
export const createErrorSubject = (group: string, type: unknown, location: unknown): SubjectSource =>
  createSubject(SubjectType.ERROR, group, {
    name: typeof type === 'string' ? type : '',
    context: typeof location === 'string' ? location : '',
  });

/** Subject of issues that do not target a specific one. */
export const DEFAULT_SUBJECT = createSubject(SubjectType.DEFAULT, DEFAULT_SUBJECT_DESCRIPTION);

/** Falls back to the description for subjects saved before they had a summary */
export const toSubjectView = ({ uuid, type, description, name, context, parts }: SubjectRecord): SubjectView => ({
  uuid,
  type: type as SubjectType,
  description,
  name: name || description,
  context,
  ...(parts?.length ? { parts: parts.map(({ part }) => toSubjectView(part)) } : {}),
});
