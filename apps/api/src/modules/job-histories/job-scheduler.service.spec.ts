import { SchedulerRegistry } from '@nestjs/schedule';
import type { JobCronTriggerView } from '@tomato/types';
import type { JobsService } from '../jobs/jobs.service';
import type { JobHistoriesService } from './job-histories.service';
import { JobSchedulerService } from './job-scheduler.service';

describe('JobSchedulerService', () => {
  let schedulerRegistry: SchedulerRegistry;
  let jobSchedulerService: JobSchedulerService;

  const cron = (cronExpression: string, isActive = true): JobCronTriggerView => ({ cronExpression, isActive });
  const scheduled = () => [...schedulerRegistry.getCronJobs().keys()].sort();

  beforeEach(() => {
    schedulerRegistry = new SchedulerRegistry();
    jobSchedulerService = new JobSchedulerService(schedulerRegistry, {} as JobsService, {} as JobHistoriesService);
  });

  afterEach(() => {
    for (const cronJob of schedulerRegistry.getCronJobs().values()) void cronJob.stop();
  });

  it('schedules each active cron trigger', () => {
    jobSchedulerService.schedule({ id: 'job-1', cronTriggers: [cron('0 1 * * *'), cron('0 2 * * *', false), cron('0 13 * * *')] });

    expect(scheduled()).toEqual(['job:job-1:0', 'job:job-1:2']);
  });

  it('replaces the crons of a saved job and removes them on delete, keeping other jobs', () => {
    jobSchedulerService.schedule({ id: 'job-1', cronTriggers: [cron('0 1 * * *'), cron('0 2 * * *')] });
    jobSchedulerService.schedule({ id: 'job-2', cronTriggers: [cron('0 3 * * *')] });

    jobSchedulerService.schedule({ id: 'job-1', cronTriggers: [cron('0 4 * * *')] });
    expect(scheduled()).toEqual(['job:job-1:0', 'job:job-2:0']);

    jobSchedulerService.unschedule({ id: 'job-1' });
    expect(scheduled()).toEqual(['job:job-2:0']);
  });
});
