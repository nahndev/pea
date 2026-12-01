import { JobSortField, JobTaskType, JobTriggerType, MAX_CRON_EXPRESSION_LENGTH, MAX_JOB_OFFSET_DAYS, MAX_JOB_OFFSET_HOURS, MAX_JOB_TASKS, MAX_JOB_TRIGGERS } from '@tomato/constants';
import { z } from 'zod';
import { analysisSchemaValues } from '@/shared/lib/analysis-schema.constants';
import { orderingParam } from '@/shared/lib/sort';
import { CRON_EXPRESSION_PATTERN } from './jobs.constants';

const requiredText = () => z.string('required').trim().min(1, 'required').max(255, 'too_long');

export const analysisTaskSchema = z.object({
  type: z.literal(JobTaskType.ANALYSIS, 'invalid'),
  name: requiredText(),
  resourceId: z.string('required').min(1, 'required'),
  repoId: z.string('required').min(1, 'required'),
  schema: z.enum(analysisSchemaValues, 'invalid'),
  addOn: z.string().optional(),
  title: requiredText(),
});

const cronTriggerSchema = z.object({
  type: z.literal(JobTriggerType.CRON),
  cronExpression: z
    .string('required')
    .trim()
    .min(1, 'required')
    .max(MAX_CRON_EXPRESSION_LENGTH, 'too_long_cron')
    .regex(CRON_EXPRESSION_PATTERN, 'invalid_cron'),
  isActive: z.boolean(),
});

const manualTriggerSchema = z.object({ type: z.literal(JobTriggerType.MANUAL), isActive: z.boolean() });

const cronsOf = (triggers: z.infer<typeof cronTriggerSchema | typeof manualTriggerSchema>[]) =>
  triggers.flatMap((trigger) => (trigger.type === JobTriggerType.CRON ? [trigger.cronExpression] : []));

const offset = (max: number, message: string) => z.number(message).int(message).min(-max, message).max(max, message);

export const jobSchema = z.object({
  name: requiredText(),
  triggers: z
    .array(z.discriminatedUnion('type', [cronTriggerSchema, manualTriggerSchema], 'invalid'))
    .min(1, 'triggers_required')
    .max(MAX_JOB_TRIGGERS, 'too_many_triggers')
    .refine((triggers) => new Set(cronsOf(triggers)).size === cronsOf(triggers).length, 'duplicated_cron'),
  offsetDay: offset(MAX_JOB_OFFSET_DAYS, 'offset_days'),
  offsetTime: offset(MAX_JOB_OFFSET_HOURS, 'offset_hours'),
  tasks: z.array(analysisTaskSchema).min(1, 'tasks_required').max(MAX_JOB_TASKS, 'too_many_tasks'),
});

export type JobInput = z.infer<typeof jobSchema>;

export const jobListParamsSchema = z.object({ ordering: orderingParam(JobSortField) });

export type JobListParams = z.infer<typeof jobListParamsSchema>;
