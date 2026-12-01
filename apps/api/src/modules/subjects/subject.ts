import { createHash } from 'node:crypto';
import { SubjectType } from '@tomato/constants';
import type { SubjectView } from '@tomato/types';
import type { Prisma, Subject } from '../../generated/client';
import { type DimensionFilter, dimensionToken } from '../../common/dimensions/dimensions';
import {
  DEFAULT_SUBJECT_DESCRIPTION,
  SUBJECT_PART_SEPARATOR,
  MAX_SUBJECT_SUMMARY_LENGTH,
  PAGE_DESCRIPTION_PATTERN,
  QUERY_TABLE_KEYWORD,
  SUBJECT_UUID_NAMESPACE,
} from './subjects.constants';

/** Short name and qualifier of a subject, for titles */
export interface SubjectSummary {
  name: string;
  qualifier: string;
}

export interface SubjectSource extends SubjectSummary {
  type: SubjectType;
  uuid: string;
  description: string;
  /** Parts of a `COMPOSITE` subject, in order */
  parts?: SubjectSource[];
  /** Dimension value of a `DIMENSION` subject */
  dimension?: DimensionFilter;
}

type SubjectFields = Pick<Subject, 'uuid' | 'type' | 'description' | 'name' | 'qualifier'> & { dimension?: { alias: string | null } | null };

export type SubjectRecord = SubjectFields & { parts?: { part: SubjectFields }[] };

const SUBJECT_FIELDS = {
  uuid: true,
  type: true,
  description: true,
  name: true,
  qualifier: true,
  dimension: { select: { alias: true } },
} satisfies Prisma.SubjectSelect;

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
  return match ? { name: match[2], qualifier: match[1] } : { name: description, qualifier: '' };
};

/** `<VERB> <table>` and the statement itself */
const summarizeQuery = (description: string): SubjectSummary => {
  const words = description.split(' ');
  const verb = words[0]?.toUpperCase() ?? '';
  const keyword = QUERY_TABLE_KEYWORD[verb];
  const index = keyword ? words.findIndex((word) => word.toUpperCase() === keyword) : -1;
  const table = index >= 0 ? words[index + 1]?.replace(/[`"[\]();,]/g, '') : undefined;
  return { name: table ? `${verb} ${table}` : verb, qualifier: description };
};

export const summarizeSubject = (type: SubjectType, description: string): SubjectSummary => {
  if (type === SubjectType.PAGE) return summarizePage(description);
  if (type === SubjectType.QUERY) return summarizeQuery(description);
  return { name: description, qualifier: '' };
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
  qualifier: truncate(summary.qualifier),
});

/** Refers to a subject inside another one's description */
export const subjectToken = (uuid: string): string => `[subject:${uuid}]`;

/** `[subject:<uuid>] [subject:<uuid>]…`, named after its parts */
export const createCompositeSubject = (parts: SubjectSource[]): SubjectSource => ({
  ...createSubject(SubjectType.COMPOSITE, parts.map(({ uuid }) => subjectToken(uuid)).join(SUBJECT_PART_SEPARATOR), {
    name: parts.map(({ name }) => name).join(SUBJECT_PART_SEPARATOR),
    qualifier: parts
      .map(({ qualifier }) => qualifier)
      .filter(Boolean)
      .join(SUBJECT_PART_SEPARATOR),
  }),
  parts,
});

/** One dimension value as a subject, to be a part of a composite one: named after its value, qualified by its type */
export const createDimensionSubject = (dimension: DimensionFilter): SubjectSource => ({
  ...createSubject(SubjectType.DIMENSION, dimensionToken(dimension), { name: dimension.value, qualifier: dimension.type }),
  dimension,
});

/** Uuids a subject filter matches: the subject and its parts */
export const subjectUuids = ({ uuid, parts = [] }: Pick<SubjectSource, 'uuid' | 'parts'>): string[] => [uuid, ...parts.map((part) => part.uuid)];

/** Error type and location come from the log: they can't be split back from the group */
export const createErrorSubject = (group: string, type: unknown, location: unknown): SubjectSource =>
  createSubject(SubjectType.ERROR, group, {
    name: typeof type === 'string' ? type : '',
    qualifier: typeof location === 'string' ? location : '',
  });

/** Subject of issues that do not target a specific one. */
export const DEFAULT_SUBJECT = createSubject(SubjectType.DEFAULT, DEFAULT_SUBJECT_DESCRIPTION);

/** Falls back to the description for subjects saved before they had a summary */
export const toSubjectView = ({ uuid, type, description, name, qualifier, parts, dimension }: SubjectRecord): SubjectView => ({
  uuid,
  type: type as SubjectType,
  description,
  name: name || description,
  qualifier,
  ...(parts?.length ? { parts: parts.map(({ part }) => toSubjectView(part)) } : {}),
  ...(dimension ? { alias: dimension.alias } : {}),
});
