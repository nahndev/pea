import type { AnalysisSchema, JobTaskType } from '@tomato/constants';
import type { LogSourceSummary } from './log-source.types';
import type { Repo } from './repo.types';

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
