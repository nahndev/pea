import type { Prisma } from '../../generated/client';

export const JOB_INCLUDE = {
  tasks: {
    orderBy: { position: 'asc' },
    include: { analysis: { include: { logSource: { select: { id: true, name: true, type: true } }, repo: true } } },
  },
} satisfies Prisma.JobInclude;

export type JobWithTasks = Prisma.JobGetPayload<{ include: typeof JOB_INCLUDE }>;

/** Tasks with their full log source, to resolve the file */
export const JOB_RUN_INCLUDE = {
  tasks: { orderBy: { position: 'asc' }, include: { analysis: { include: { logSource: true, repo: true } } } },
} satisfies Prisma.JobInclude;

export type JobToRun = Prisma.JobGetPayload<{ include: typeof JOB_RUN_INCLUDE }>;

export interface JobData {
  name?: string;
  cronExpression?: string;
  isActive?: boolean;
}

export interface AnalysisTaskData {
  type: string;
  name: string;
  logSourceId: string;
  repoId: string;
  schema: string;
  addOn: string | null;
  title: string;
}
