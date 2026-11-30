import type { AnalysisSchema, ErrorCode, JobHistoryStatus, JobLogLevel, JobTaskStatus, JobTaskType, JobTrigger } from '@tomato/constants';
import type { LogSourceSummary } from './log-source.types';
import type { Repo } from './repo.types';
import type { UserSummary } from './user.types';

export interface AnalysisTaskView {
  id: string;
  type: typeof JobTaskType.ANALYSIS;
  name: string;
  position: number;
  logSource: LogSourceSummary;
  repo: Repo;
  schema: AnalysisSchema;
  addOn: string | null;
  title: string;
}

export interface JobSummary {
  id: string;
  name: string;
  cronExpression: string;
  isActive: boolean;
  taskCount: number;
  updatedAt: string;
}

export interface JobView extends JobSummary {
  tasks: AnalysisTaskView[];
  createdAt: string;
}

export interface JobHistoryParams {
  cronExpression: string;
  /** Fire time of the schedule, or the click time of a manual run */
  runAt: string;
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
  logSource: LogSourceSummary;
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
