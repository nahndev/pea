import { JobTaskType } from '@tomato/constants';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import type { LogAnalysisSchema } from '../../add-ons/add-ons.types';
import { LOG_ANALYSIS_SCHEMAS } from '../jobs.constants';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class AnalysisTaskDto {
  @IsIn([JobTaskType.ANALYSIS])
  type: typeof JobTaskType.ANALYSIS;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsUUID()
  logSourceId: string;

  @IsUUID()
  repoId: string;

  @IsIn(LOG_ANALYSIS_SCHEMAS)
  schema: LogAnalysisSchema;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  addOn?: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;
}
