import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { type AnalysisTaskData, JOB_INCLUDE, JOB_RUN_INCLUDE, type JobData, type JobToRun, type JobWithTasks } from './jobs.types';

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

  create(data: Required<Omit<JobData, 'isActive'>> & Pick<JobData, 'isActive'>, tasks: AnalysisTaskData[]): Promise<JobWithTasks> {
    return this.prismaService.job.create({ data: { ...data, tasks: { create: toTaskCreates(tasks) } }, include: JOB_INCLUDE });
  }

  /** `tasks` replaces every task of the job */
  update(id: string, data: JobData, tasks?: AnalysisTaskData[]): Promise<JobWithTasks> {
    return this.prismaService.$transaction(async (tx) => {
      if (tasks) await tx.jobTask.deleteMany({ where: { jobId: id } });
      return tx.job.update({
        where: { id },
        data: { ...data, ...(tasks && { tasks: { create: toTaskCreates(tasks) } }) },
        include: JOB_INCLUDE,
      });
    });
  }

  async delete(id: string): Promise<void> {
    await this.prismaService.job.delete({ where: { id } });
  }
}
