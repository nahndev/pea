export const AnalysisSchema = {
  API: 'API',
  QUERY: 'QUERY',
  BUG: 'BUG',
  FRONTEND: 'FRONTEND',
  N_PLUS_ONE: 'N_PLUS_ONE',
} as const;

export type AnalysisSchema = (typeof AnalysisSchema)[keyof typeof AnalysisSchema];
