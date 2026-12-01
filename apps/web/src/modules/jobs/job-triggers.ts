import type { JobSummary } from '@tomato/types';

/** Runs on its own: has an active schedule; every job can also be run with Run */
export const isScheduled = ({ cronTriggers }: Pick<JobSummary, 'cronTriggers'>) => cronTriggers.some(({ isActive }) => isActive);
