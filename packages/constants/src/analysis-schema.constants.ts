export const AnalysisSchema = {
  API: 'API',
  QUERY: 'QUERY',
  BUG: 'BUG',
  FRONTEND: 'FRONTEND',
} as const;

export type AnalysisSchema = (typeof AnalysisSchema)[keyof typeof AnalysisSchema];
