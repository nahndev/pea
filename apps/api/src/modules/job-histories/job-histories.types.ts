import type { JobHistoryStatus, JobTrigger } from '@tomato/constants';
import type { JobHistoryError, JobHistoryLog, JobHistoryParams, JobHistoryTaskDetail } from '@tomato/types';
import type { Prisma } from '../../generated/client';

export const JOB_HISTORY_INCLUDE = { job: { select: { id: true, name: true } } } satisfies Prisma.JobHistoryInclude;

/** The list skips the heavy columns */
export const JOB_HISTORY_LIST_OMIT = { params: true, logs: true, errors: true } satisfies Prisma.JobHistoryOmit;

export type JobHistoryRecord = Prisma.JobHistoryGetPayload<{ include: typeof JOB_HISTORY_INCLUDE }>;

export type JobHistoryListRecord = Prisma.JobHistoryGetPayload<{ include: typeof JOB_HISTORY_INCLUDE; omit: typeof JOB_HISTORY_LIST_OMIT }>;

export interface CreateJobHistoryData {
  jobId: string;
  trigger: JobTrigger;
  taskCount: number;
  params: JobHistoryParams;
}

export interface JobHistoryFilter {
  jobId?: string;
  status?: JobHistoryStatus;
  /** Inclusive */
  from?: Date;
  /** Exclusive */
  to?: Date;
}

/** What a run writes while it goes */
export interface JobRunState {
  details: JobHistoryTaskDetail[];
  logs: JobHistoryLog[];
  errors: JobHistoryError[];
}
