import type { Prisma } from '../../generated/client';

const TRIGGER_INCLUDE = {
  cronTriggers: { orderBy: { id: 'asc' } },
  manualTrigger: true,
} satisfies Prisma.JobInclude;

export const JOB_INCLUDE = {
  ...TRIGGER_INCLUDE,
  tasks: {
    orderBy: { position: 'asc' },
    include: { analysis: { include: { resource: { select: { id: true, name: true, type: true } }, repo: true } } },
  },
} satisfies Prisma.JobInclude;

export type JobWithTasks = Prisma.JobGetPayload<{ include: typeof JOB_INCLUDE }>;

/** Tasks with their full resource, to resolve the file */
export const JOB_RUN_INCLUDE = {
  ...TRIGGER_INCLUDE,
  tasks: { orderBy: { position: 'asc' }, include: { analysis: { include: { resource: true, repo: true } } } },
} satisfies Prisma.JobInclude;

export type JobToRun = Prisma.JobGetPayload<{ include: typeof JOB_RUN_INCLUDE }>;

export interface JobData {
  name?: string;
  offsetDay?: number;
  offsetTime?: number;
}

export interface JobTriggersData {
  crons: { cronExpression: string; isActive: boolean }[];
  manual: { isActive: boolean } | null;
}

export interface AnalysisTaskData {
  type: string;
  name: string;
  resourceId: string;
  repoId: string;
  schema: string;
  addOn: string | null;
  title: string;
}
