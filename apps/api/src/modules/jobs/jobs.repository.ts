import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { type AnalysisTaskData, JOB_INCLUDE, JOB_RUN_INCLUDE, type JobData, type JobToRun, type JobTriggersData, type JobWithTasks } from './jobs.types';

const toTriggerCreates = ({ crons, manual }: JobTriggersData) => ({
  cronTriggers: { create: crons },
  ...(manual && { manualTrigger: { create: manual } }),
});

const toTaskCreates = (tasks: AnalysisTaskData[]) =>
  tasks.map(({ type, name, ...analysis }, position) => ({ type, name, position, analysis: { create: analysis } }));

@Injectable()
export class JobsRepository {
  constructor(private readonly prismaService: PrismaService) {}

  findAll(): Promise<JobWithTasks[]> {
    return this.prismaService.job.findMany({ orderBy: [{ name: 'asc' }, { id: 'asc' }], include: JOB_INCLUDE });
  }

  findById(id: string): Promise<JobWithTasks | null> {
    return this.prismaService.job.findUnique({ where: { id }, include: JOB_INCLUDE });
  }

  findToRun(id: string): Promise<JobToRun | null> {
    return this.prismaService.job.findUnique({ where: { id }, include: JOB_RUN_INCLUDE });
  }

  create(data: JobData & { name: string }, triggers: JobTriggersData, tasks: AnalysisTaskData[]): Promise<JobWithTasks> {
    return this.prismaService.job.create({
      data: { ...data, ...toTriggerCreates(triggers), tasks: { create: toTaskCreates(tasks) } },
      include: JOB_INCLUDE,
    });
  }

  /** `triggers` replaces every trigger of the job, `tasks` every task */
  update(id: string, data: JobData, triggers?: JobTriggersData, tasks?: AnalysisTaskData[]): Promise<JobWithTasks> {
    return this.prismaService.$transaction(async (tx) => {
      if (triggers) {
        await tx.jobCronTrigger.deleteMany({ where: { jobId: id } });
        await tx.jobManualTrigger.deleteMany({ where: { jobId: id } });
      }
      if (tasks) await tx.jobTask.deleteMany({ where: { jobId: id } });
      return tx.job.update({
        where: { id },
        data: { ...data, ...(triggers && toTriggerCreates(triggers)), ...(tasks && { tasks: { create: toTaskCreates(tasks) } }) },
        include: JOB_INCLUDE,
      });
    });
  }

  async delete(id: string): Promise<void> {
    await this.prismaService.job.delete({ where: { id } });
  }
}
