import type { Prisma } from '../../generated/client';

export const RESOURCE_INCLUDE = { tasks: { select: { jobTask: { select: { jobId: true } } } } } satisfies Prisma.ResourceInclude;

export type ResourceWithTasks = Prisma.ResourceGetPayload<{ include: typeof RESOURCE_INCLUDE }>;
