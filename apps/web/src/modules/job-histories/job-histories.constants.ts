import { JobHistoryStatus, JobLogLevel, JobTaskStatus, JobTrigger } from '@tomato/constants';
import type { StatusStyle } from '@/shared/components/status-badge';

export const JOB_HISTORY_STATUS_STYLE: Record<JobHistoryStatus, StatusStyle> = {
  [JobHistoryStatus.RUNNING]: { label: 'Running', intent: 'info' },
  [JobHistoryStatus.COMPLETED]: { label: 'Completed', intent: 'success' },
  [JobHistoryStatus.PARTIAL]: { label: 'Partly failed', intent: 'warning' },
  [JobHistoryStatus.FAILED]: { label: 'Failed', intent: 'danger' },
};

export const JOB_TASK_STATUS_STYLE: Record<JobTaskStatus, StatusStyle> = {
  [JobTaskStatus.COMPLETED]: { label: 'Completed', intent: 'success' },
  [JobTaskStatus.FAILED]: { label: 'Failed', intent: 'danger' },
};

export const JOB_TRIGGER_LABEL: Record<JobTrigger, string> = {
  [JobTrigger.SCHEDULE]: 'Schedule',
  [JobTrigger.MANUAL]: 'Manual',
};

export const JOB_LOG_LEVEL_CLASS: Record<JobLogLevel, string> = {
  [JobLogLevel.INFO]: 'text-muted-foreground',
  [JobLogLevel.WARN]: 'text-warning',
  [JobLogLevel.ERROR]: 'text-danger',
};

export const JOB_HISTORY_POLL_INTERVAL_MS = 2000;

/** Select value for "no filter" */
export const ALL_FILTER = 'all';
