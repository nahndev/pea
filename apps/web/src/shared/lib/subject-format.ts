import { SubjectType } from '@tomato/constants';
import { format } from 'sql-formatter';
import { SubjectFormat } from './subject-format.constants';

const ENDPOINT_PATTERN = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+(\/\S*)$/;
const SQL_START_PATTERN = /^\s*(?:SELECT|INSERT|UPDATE|DELETE|WITH|REPLACE)\b/i;

export interface Endpoint {
  method: string;
  url: string;
}

/** `GET /api/users` as its method and URL */
export const parseEndpoint = (text: string): Endpoint | undefined => {
  const match = ENDPOINT_PATTERN.exec(text.trim());
  return match ? { method: match[1], url: match[2] } : undefined;
};

/** By the subject type first, then by the text, so composite or old subjects still get a format */
export function detectSubjectFormat(type: SubjectType, text: string): SubjectFormat {
  if (parseEndpoint(text)) return SubjectFormat.API;
  if (type === SubjectType.QUERY || SQL_START_PATTERN.test(text)) return SubjectFormat.SQL;
  if (type === SubjectType.ERROR) return SubjectFormat.LOG;
  return SubjectFormat.TEXT;
}

/** SQL on several indented lines; the text as is when it can't be parsed */
export const formatSql = (sql: string): string => {
  try {
    return format(sql, { language: 'sql', paramTypes: { positional: true }, keywordCase: 'preserve', tabWidth: 2 });
  } catch {
    return sql;
  }
};
