import { JobTriggerType } from '@tomato/constants';
import type { JobSummary, JobTriggerView } from '@tomato/types';

export type CronTriggerView = Extract<JobTriggerView, { type: typeof JobTriggerType.CRON }>;

export const cronTriggersOf = ({ triggers }: Pick<JobSummary, 'triggers'>): CronTriggerView[] =>
  triggers.filter((trigger): trigger is CronTriggerView => trigger.type === JobTriggerType.CRON);

/** Runs on its own: has an active schedule */
export const isScheduled = (job: Pick<JobSummary, 'triggers'>) => cronTriggersOf(job).some(({ isActive }) => isActive);

export const canRunManually = ({ triggers }: Pick<JobSummary, 'triggers'>) =>
  triggers.some(({ type, isActive }) => type === JobTriggerType.MANUAL && isActive);
