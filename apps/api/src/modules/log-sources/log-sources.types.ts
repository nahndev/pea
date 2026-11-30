import type { Prisma } from '../../generated/client';

export const LOG_SOURCE_INCLUDE = { tasks: { select: { jobTask: { select: { jobId: true } } } } } satisfies Prisma.LogSourceInclude;

export type LogSourceWithTasks = Prisma.LogSourceGetPayload<{ include: typeof LOG_SOURCE_INCLUDE }>;
