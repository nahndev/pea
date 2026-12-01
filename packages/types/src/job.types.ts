import type { AnalysisSchema, ErrorCode, JobHistoryStatus, JobLogLevel, JobTaskStatus, JobTaskType, JobTrigger, JobTriggerType } from '@tomato/constants';
import type { ResourceSummary } from './resource.types';
import type { Repo } from './repo.types';
import type { UserSummary } from './user.types';

export interface AnalysisTaskView {
  id: string;
  type: typeof JobTaskType.ANALYSIS;
  name: string;
  position: number;
  resource: ResourceSummary;
  repo: Repo;
  schema: AnalysisSchema;
  addOn: string | null;
  title: string;
}

export type JobTriggerView =
  | { type: typeof JobTriggerType.CRON; cronExpression: string; isActive: boolean }
  | { type: typeof JobTriggerType.MANUAL; isActive: boolean };

export interface JobSummary {
  id: string;
  name: string;
  /** The manual trigger first, then the cron triggers */
  triggers: JobTriggerView[];
  /** Days added to the run time for `{date}` / `{time}`, e.g. `-1` reads yesterday's log */
  offsetDay: number;
  /** Hours added to the run time for `{date}` / `{time}` */
  offsetTime: number;
  taskCount: number;
  updatedAt: string;
}

export interface JobView extends JobSummary {
  tasks: AnalysisTaskView[];
  createdAt: string;
}

export interface JobHistoryParams {
  /** Schedule that started the run, `null` for Run */
  cronExpression: string | null;
  /** Fire time of the schedule, or the click time of a manual run */
  runAt: string;
  /** `runAt` shifted by the offsets: the moment of `{date}` / `{time}`; missing in runs before offsets */
  logAt?: string;
  offsetDay?: number;
  offsetTime?: number;
  triggeredBy: UserSummary | null;
}

export interface JobHistoryLog {
  at: string;
  level: JobLogLevel;
  message: string;
}

export interface JobHistoryError {
  /** Missing for an error of the whole run */
  taskId?: string;
  code: ErrorCode;
  /** Raw cause of an unexpected error */
  detail?: string;
}

export interface JobHistoryTaskDetail {
  taskId: string;
  name: string;
  schema: AnalysisSchema;
  addOn: string | null;
  repo: Repo;
  resource: ResourceSummary;
  /** Resolved path of the log file */
  file: string | null;
  title: string;
  status: JobTaskStatus;
  analysisId: string | null;
  issueCount: number | null;
  startedAt: string;
  finishedAt: string;
}

export interface JobHistorySummary {
  id: string;
  job: Pick<JobSummary, 'id' | 'name'>;
  trigger: JobTrigger;
  status: JobHistoryStatus;
  taskCount: number;
  failedTaskCount: number;
  startedAt: string;
  finishedAt: string | null;
}

export interface JobHistoryView extends JobHistorySummary {
  params: JobHistoryParams;
  details: JobHistoryTaskDetail[];
  logs: JobHistoryLog[];
  errors: JobHistoryError[];
}
