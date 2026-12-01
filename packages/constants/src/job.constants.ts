export const JobTaskType = {
  ANALYSIS: 'ANALYSIS',
} as const;

export type JobTaskType = (typeof JobTaskType)[keyof typeof JobTaskType];

export const MAX_JOB_TASKS = 20;

export const MAX_CRON_EXPRESSION_LENGTH = 100;

/** `CRON`: runs on its schedule; `MANUAL`: allows Run. A job has any number of `CRON` triggers and at most one `MANUAL` */
export const JobTriggerType = {
  CRON: 'CRON',
  MANUAL: 'MANUAL',
} as const;

export type JobTriggerType = (typeof JobTriggerType)[keyof typeof JobTriggerType];

/** `{date}` / `{time}` of a run are its run time shifted by the job offsets, in days and hours */
export const MAX_JOB_OFFSET_DAYS = 365;

export const MAX_JOB_OFFSET_HOURS = 23;

export const MAX_JOB_TRIGGERS = 10;

export const JobEvent = {
  SAVED: 'job.saved',
  DELETED: 'job.deleted',
} as const;

export type JobEvent = (typeof JobEvent)[keyof typeof JobEvent];

export const JobTrigger = {
  SCHEDULE: 'SCHEDULE',
  MANUAL: 'MANUAL',
} as const;

export type JobTrigger = (typeof JobTrigger)[keyof typeof JobTrigger];

/** `PARTIAL`: some tasks failed */
export const JobHistoryStatus = {
  RUNNING: 'RUNNING',
  COMPLETED: 'COMPLETED',
  PARTIAL: 'PARTIAL',
  FAILED: 'FAILED',
} as const;

export type JobHistoryStatus = (typeof JobHistoryStatus)[keyof typeof JobHistoryStatus];

export const JobTaskStatus = {
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
} as const;

export type JobTaskStatus = (typeof JobTaskStatus)[keyof typeof JobTaskStatus];

export const JobLogLevel = {
  INFO: 'INFO',
  WARN: 'WARN',
  ERROR: 'ERROR',
} as const;

export type JobLogLevel = (typeof JobLogLevel)[keyof typeof JobLogLevel];
