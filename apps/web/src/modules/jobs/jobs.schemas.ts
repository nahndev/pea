import { JobSortField, JobTaskType, MAX_CRON_EXPRESSION_LENGTH, MAX_JOB_TASKS } from '@tomato/constants';
import { z } from 'zod';
import { analysisSchemaValues } from '@/shared/lib/analysis-schema.constants';
import { orderingParam } from '@/shared/lib/sort';
import { CRON_EXPRESSION_PATTERN } from './jobs.constants';

const requiredText = () => z.string('required').trim().min(1, 'required').max(255, 'too_long');

export const analysisTaskSchema = z.object({
  type: z.literal(JobTaskType.ANALYSIS, 'invalid'),
  name: requiredText(),
  logSourceId: z.string('required').min(1, 'required'),
  repoId: z.string('required').min(1, 'required'),
  schema: z.enum(analysisSchemaValues, 'invalid'),
  addOn: z.string().optional(),
  title: requiredText(),
});

export const jobSchema = z.object({
  name: requiredText(),
  cronExpression: z
    .string('required')
    .trim()
    .min(1, 'required')
    .max(MAX_CRON_EXPRESSION_LENGTH, 'too_long_cron')
    .regex(CRON_EXPRESSION_PATTERN, 'invalid_cron'),
  isActive: z.boolean(),
  tasks: z.array(analysisTaskSchema).min(1, 'tasks_required').max(MAX_JOB_TASKS, 'too_many_tasks'),
});

export type JobInput = z.infer<typeof jobSchema>;

export const jobListParamsSchema = z.object({ ordering: orderingParam(JobSortField) });

export type JobListParams = z.infer<typeof jobListParamsSchema>;
