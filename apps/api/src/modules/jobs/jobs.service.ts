import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { type AnalysisSchema, ErrorCode, JobEvent, type JobSortField, JobTaskType, JobTriggerType } from '@tomato/constants';
import type { AnalysisTaskView, JobSummary, JobTriggerView, JobView } from '@tomato/types';
import { Prisma } from '../../generated/client';
import { type Ordering, sortItems } from '../../common/sort/sort';
import { AddOnsService } from '../add-ons/add-ons.service';
import { ResourcesService } from '../resources/resources.service';
import { ReposService } from '../repos/repos.service';
import type { AnalysisTaskDto } from './dto/analysis-task.dto';
import type { JobTriggerDto } from './dto/job-trigger.dto';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { JobsRepository } from './jobs.repository';
import type { AnalysisTaskData, JobToRun, JobTriggersData, JobWithTasks } from './jobs.types';

const UNIQUE_VIOLATION_CODE = 'P2002';
const FOREIGN_KEY_VIOLATION_CODE = 'P2003';

const SORT_VALUE: Record<JobSortField, (job: JobSummary) => string | number> = {
  name: ({ name }) => name,
  cronExpression: ({ triggers }) => cronExpressionsOf(triggers).join(', '),
  taskCount: ({ taskCount }) => taskCount,
  isActive: ({ triggers }) => Number(triggers.some(({ isActive }) => isActive)),
  updatedAt: ({ updatedAt }) => Date.parse(updatedAt),
};

const cronExpressionsOf = (triggers: JobTriggerView[]) =>
  triggers.flatMap((trigger) => (trigger.type === JobTriggerType.CRON ? [trigger.cronExpression] : []));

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

  async create({ tasks, triggers, ...data }: CreateJobDto): Promise<JobView> {
    const triggerData = this.toTriggersData(triggers);
    const taskData = await this.toTaskData(tasks);
    return this.emitSaved(this.toView(await this.save(() => this.jobsRepository.create(data, triggerData, taskData))));
  }

  async update(id: string, { tasks, triggers, ...data }: UpdateJobDto): Promise<JobView> {
    await this.findRecord(id);
    const triggerData = triggers && this.toTriggersData(triggers);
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

  /** At most one manual trigger and one trigger per cron expression */
  private toTriggersData(triggers: JobTriggerDto[]): JobTriggersData {
    const manuals = triggers.filter(({ type }) => type === JobTriggerType.MANUAL);
    const crons = triggers.flatMap(({ type, cronExpression, isActive = true }) =>
      type === JobTriggerType.CRON && cronExpression ? [{ cronExpression, isActive }] : [],
    );
    if (manuals.length > 1 || new Set(crons.map(({ cronExpression }) => cronExpression)).size < crons.length)
      throw new BadRequestException({ code: ErrorCode.JOB_TRIGGER_DUPLICATED });
    return { crons, manual: manuals[0] ? { isActive: manuals[0].isActive ?? true } : null };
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

  private toSummary({ id, name, cronTriggers, manualTrigger, offsetDay, offsetTime, tasks, updatedAt }: JobWithTasks): JobSummary {
    const triggers: JobTriggerView[] = [
      ...(manualTrigger ? [{ type: JobTriggerType.MANUAL, isActive: manualTrigger.isActive }] : []),
      ...cronTriggers.map(({ cronExpression, isActive }) => ({ type: JobTriggerType.CRON, cronExpression, isActive })),
    ];
    return {
      id,
      name,
      triggers,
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
