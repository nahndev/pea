import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { type AnalysisSchema, ErrorCode, JobEvent, type JobSortField, JobTaskType } from '@tomato/constants';
import type { AnalysisTaskView, JobSummary, JobView } from '@tomato/types';
import { Prisma } from '../../generated/client';
import { type Ordering, sortItems } from '../../common/sort/sort';
import { AddOnsService } from '../add-ons/add-ons.service';
import { ResourcesService } from '../resources/resources.service';
import { ReposService } from '../repos/repos.service';
import type { AnalysisTaskDto } from './dto/analysis-task.dto';
import type { JobCronTriggerDto } from './dto/job-cron-trigger.dto';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { JobsRepository } from './jobs.repository';
import type { AnalysisTaskData, CronTriggerData, JobToRun, JobWithTasks } from './jobs.types';

const UNIQUE_VIOLATION_CODE = 'P2002';
const FOREIGN_KEY_VIOLATION_CODE = 'P2003';

const SORT_VALUE: Record<JobSortField, (job: JobSummary) => string | number> = {
  name: ({ name }) => name,
  cronExpression: ({ cronTriggers }) => cronTriggers.map(({ cronExpression }) => cronExpression).join(', '),
  taskCount: ({ taskCount }) => taskCount,
  isActive: ({ cronTriggers }) => Number(cronTriggers.some(({ isActive }) => isActive)),
  updatedAt: ({ updatedAt }) => Date.parse(updatedAt),
};

const hasPrismaCode = (error: unknown, code: string) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;

@Injectable()
export class JobsService {
  constructor(
    private readonly jobsRepository: JobsRepository,
    private readonly resourcesService: ResourcesService,
    private readonly reposService: ReposService,
    private readonly addOnsService: AddOnsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async findAll(ordering: Ordering<JobSortField> = []): Promise<JobSummary[]> {
    const jobs = await this.jobsRepository.findAll();
    return sortItems(jobs.map((job) => this.toSummary(job)), SORT_VALUE, ordering);
  }

  async findOne(id: string): Promise<JobView> {
    return this.toView(await this.findRecord(id));
  }

  async findToRun(id: string): Promise<JobToRun> {
    const job = await this.jobsRepository.findToRun(id);
    if (!job) throw new NotFoundException({ code: ErrorCode.JOB_NOT_FOUND });
    return job;
  }

  async create({ tasks, cronTriggers, ...data }: CreateJobDto): Promise<JobView> {
    const triggerData = this.toCronTriggerData(cronTriggers);
    const taskData = await this.toTaskData(tasks);
    return this.emitSaved(this.toView(await this.save(() => this.jobsRepository.create(data, triggerData, taskData))));
  }

  async update(id: string, { tasks, cronTriggers, ...data }: UpdateJobDto): Promise<JobView> {
    await this.findRecord(id);
    const triggerData = cronTriggers && this.toCronTriggerData(cronTriggers);
    const taskData = tasks && (await this.toTaskData(tasks));
    return this.emitSaved(this.toView(await this.save(() => this.jobsRepository.update(id, data, triggerData, taskData))));
  }

  async remove(id: string): Promise<void> {
    await this.findRecord(id);
    await this.jobsRepository.delete(id);
    this.eventEmitter.emit(JobEvent.DELETED, { id });
  }

  private emitSaved(job: JobView): JobView {
    this.eventEmitter.emit(JobEvent.SAVED, job);
    return job;
  }

  private async findRecord(id: string): Promise<JobWithTasks> {
    const job = await this.jobsRepository.findById(id);
    if (!job) throw new NotFoundException({ code: ErrorCode.JOB_NOT_FOUND });
    return job;
  }

  /** One trigger per cron expression */
  private toCronTriggerData(cronTriggers: JobCronTriggerDto[]): CronTriggerData[] {
    const data = cronTriggers.map(({ cronExpression, isActive = true }) => ({ cronExpression, isActive }));
    if (new Set(data.map(({ cronExpression }) => cronExpression)).size < data.length)
      throw new BadRequestException({ code: ErrorCode.JOB_CRON_TRIGGER_DUPLICATED });
    return data;
  }

  private async toTaskData(tasks: AnalysisTaskDto[]): Promise<AnalysisTaskData[]> {
    for (const { resourceId, repoId, schema, addOn } of tasks) {
      await this.resourcesService.verify(resourceId);
      await this.reposService.findOne(repoId);
      if (addOn) this.addOnsService.verify(addOn, schema);
    }
    return tasks.map(({ addOn, ...task }) => ({ ...task, addOn: addOn ?? null }));
  }

  private async save(write: () => Promise<JobWithTasks>): Promise<JobWithTasks> {
    try {
      return await write();
    } catch (error) {
      if (hasPrismaCode(error, UNIQUE_VIOLATION_CODE)) throw new ConflictException({ code: ErrorCode.JOB_ALREADY_EXISTS });
      if (hasPrismaCode(error, FOREIGN_KEY_VIOLATION_CODE)) throw new NotFoundException({ code: ErrorCode.NOT_FOUND });
      throw error;
    }
  }

  private toSummary({ id, name, cronTriggers, offsetDay, offsetTime, tasks, updatedAt }: JobWithTasks): JobSummary {
    return {
      id,
      name,
      cronTriggers: cronTriggers.map(({ cronExpression, isActive }) => ({ cronExpression, isActive })),
      offsetDay,
      offsetTime,
      taskCount: tasks.length,
      updatedAt: updatedAt.toISOString(),
    };
  }

  private toView(job: JobWithTasks): JobView {
    return {
      ...this.toSummary(job),
      tasks: job.tasks.flatMap(({ analysis, ...task }) => (analysis ? [this.toTaskView(task, analysis)] : [])),
      createdAt: job.createdAt.toISOString(),
    };
  }

  private toTaskView(
    { id, name, position }: Pick<JobWithTasks['tasks'][number], 'id' | 'name' | 'position'>,
    analysis: NonNullable<JobWithTasks['tasks'][number]['analysis']>,
  ): AnalysisTaskView {
    const { resource, repo, schema, addOn, title } = analysis;
    return {
      id,
      type: JobTaskType.ANALYSIS,
      name,
      position,
      resource: this.resourcesService.toSummary(resource),
      repo: { id: repo.id, name: repo.name, slug: repo.slug },
      schema: schema as AnalysisSchema,
      addOn,
      title,
    };
  }
}
