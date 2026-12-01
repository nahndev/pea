import { MAX_JOB_OFFSET_DAYS, MAX_JOB_OFFSET_HOURS, MAX_JOB_TASKS, MAX_JOB_TRIGGERS } from '@tomato/constants';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { AnalysisTaskDto } from './analysis-task.dto';
import { JobTriggerDto } from './job-trigger.dto';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateJobDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_JOB_TRIGGERS)
  @ValidateNested({ each: true })
  @Type(() => JobTriggerDto)
  triggers: JobTriggerDto[];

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
