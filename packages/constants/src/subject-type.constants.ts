export const SubjectType = {
  DEFAULT: 'DEFAULT',
  API: 'API',
  ERROR: 'ERROR',
  PAGE: 'PAGE',
} as const;

export type SubjectType = (typeof SubjectType)[keyof typeof SubjectType];
