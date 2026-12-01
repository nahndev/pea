import { MAX_JOB_OFFSET_DAYS, MAX_JOB_OFFSET_HOURS, MAX_JOB_CRON_TRIGGERS, MAX_JOB_TASKS } from '@tomato/constants';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { AnalysisTaskDto } from './analysis-task.dto';
import { JobCronTriggerDto } from './job-cron-trigger.dto';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateJobDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  /** Schedules; none for a job only run with Run */
  @IsArray()
  @ArrayMaxSize(MAX_JOB_CRON_TRIGGERS)
  @ValidateNested({ each: true })
  @Type(() => JobCronTriggerDto)
  cronTriggers: JobCronTriggerDto[];

  @IsOptional()
  @IsInt()
  @Min(-MAX_JOB_OFFSET_DAYS)
  @Max(MAX_JOB_OFFSET_DAYS)
  offsetDay?: number;

  @IsOptional()
  @IsInt()
  @Min(-MAX_JOB_OFFSET_HOURS)
  @Max(MAX_JOB_OFFSET_HOURS)
  offsetTime?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_JOB_TASKS)
  @ValidateNested({ each: true })
  @Type(() => AnalysisTaskDto)
  tasks: AnalysisTaskDto[];
}
