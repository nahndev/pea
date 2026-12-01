export const SubjectType = {
  DEFAULT: 'DEFAULT',
  API: 'API',
  ERROR: 'ERROR',
  PAGE: 'PAGE',
  QUERY: 'QUERY',
  COMPOSITE: 'COMPOSITE',
  IDENTITY: 'IDENTITY',
} as const;

export type SubjectType = (typeof SubjectType)[keyof typeof SubjectType];
