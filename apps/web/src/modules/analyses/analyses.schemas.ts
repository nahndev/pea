import { AnalysisSchema } from '@tomato/constants';
import { z } from 'zod';
import { analysisSchemaValues } from '@/shared/lib/analysis-schema.constants';
import { logFileSchema } from '@/shared/lib/log-file.schemas';
import { API_METRIC_FILE_FIELD, BUG_LOG_FILE_FIELD, FRONTEND_METRIC_FILE_FIELD, N_PLUS_ONE_LOG_FILE_FIELD } from './analyses.constants';

const requiredText = (max = 255) => z.string('required').trim().min(1, 'required').max(max, 'too_long');

const commonShape = {
  repo: requiredText(),
  title: requiredText(),
};

const addOnSchema = z.string().min(1, 'invalid').max(64, 'invalid').optional();

const apiMetricAnalysisSchema = z.object({
  ...commonShape,
  schema: z.enum(analysisSchemaValues).exclude([AnalysisSchema.BUG, AnalysisSchema.FRONTEND, AnalysisSchema.N_PLUS_ONE]),
  [API_METRIC_FILE_FIELD.name]: logFileSchema,
  addOn: addOnSchema,
});

const bugAnalysisSchema = z.object({
  ...commonShape,
  schema: z.literal(AnalysisSchema.BUG),
  [BUG_LOG_FILE_FIELD.name]: logFileSchema,
  addOn: addOnSchema,
});

const frontendAnalysisSchema = z.object({
  ...commonShape,
  schema: z.literal(AnalysisSchema.FRONTEND),
  [FRONTEND_METRIC_FILE_FIELD.name]: logFileSchema,
  addOn: addOnSchema,
});

const nPlusOneAnalysisSchema = z.object({
  ...commonShape,
  schema: z.literal(AnalysisSchema.N_PLUS_ONE),
  [N_PLUS_ONE_LOG_FILE_FIELD.name]: logFileSchema,
  addOn: addOnSchema,
});

export const createAnalysisSchema = z.discriminatedUnion(
  'schema',
  [apiMetricAnalysisSchema, bugAnalysisSchema, frontendAnalysisSchema, nPlusOneAnalysisSchema],
  'required',
);

export type CreateAnalysisInput = z.infer<typeof createAnalysisSchema>;
