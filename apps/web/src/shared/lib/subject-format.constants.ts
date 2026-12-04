/** How a subject is shown */
export const SubjectFormat = {
  SQL: 'sql',
  API: 'api',
  LOG: 'log',
  TEXT: 'text',
} as const;

export type SubjectFormat = (typeof SubjectFormat)[keyof typeof SubjectFormat];
