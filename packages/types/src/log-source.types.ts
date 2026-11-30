import type { LogSourceType } from '@tomato/constants';

export interface LogSourceSummary {
  id: string;
  name: string;
  type: LogSourceType;
}

export interface LogSourceView extends LogSourceSummary {
  filePattern: string;
  dateFormat: string;
  timeFormat: string;
  jobCount: number;
  createdAt: string;
  updatedAt: string;
}
