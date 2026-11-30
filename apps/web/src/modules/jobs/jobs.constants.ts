import { AnalysisSchema } from '@tomato/constants';

export type JobAnalysisSchema = Exclude<AnalysisSchema, typeof AnalysisSchema.DATABASE>;

export const JOB_ANALYSIS_SCHEMAS: [JobAnalysisSchema, ...JobAnalysisSchema[]] = [AnalysisSchema.API, AnalysisSchema.QUERY, AnalysisSchema.BUG, AnalysisSchema.FRONTEND];

/** 5 or 6 fields; the API checks the values */
export const CRON_EXPRESSION_PATTERN = /^\S+(\s+\S+){4,5}$/;

export const DEFAULT_CRON_EXPRESSION = '0 1 * * *';

export const DEFAULT_TASK_TITLE = '{date}';

export const JOB_FIELD_ERRORS: Record<string, string> = {
  required: 'This field is required.',
  too_long: 'Must be at most 255 characters.',
  too_long_cron: 'Must be at most 100 characters.',
  invalid_cron: 'Use 5 or 6 fields, e.g. 0 1 * * * for every day at 01:00.',
  tasks_required: 'Add at least one task.',
  too_many_tasks: 'Too many tasks.',
  invalid: 'This value is not valid.',
};
