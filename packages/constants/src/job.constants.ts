export const JobTaskType = {
  ANALYSIS: 'ANALYSIS',
} as const;

export type JobTaskType = (typeof JobTaskType)[keyof typeof JobTaskType];

export const MAX_JOB_TASKS = 20;

export const MAX_CRON_EXPRESSION_LENGTH = 100;
