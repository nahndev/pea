export const SubjectType = {
  DEFAULT: 'DEFAULT',
  API: 'API',
  ERROR: 'ERROR',
  PAGE: 'PAGE',
  QUERY: 'QUERY',
  CONTEXT: 'CONTEXT',
  COMPOSITE: 'COMPOSITE',
} as const;

export type SubjectType = (typeof SubjectType)[keyof typeof SubjectType];
