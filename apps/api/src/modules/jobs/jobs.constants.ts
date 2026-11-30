import { AnalysisSchema } from '@tomato/constants';
import type { LogAnalysisSchema } from '../add-ons/add-ons.types';

export const LOG_ANALYSIS_SCHEMAS: LogAnalysisSchema[] = [AnalysisSchema.API, AnalysisSchema.QUERY, AnalysisSchema.BUG, AnalysisSchema.FRONTEND];
