import { MAX_CRON_EXPRESSION_LENGTH, MAX_JOB_TASKS } from '@tomato/constants';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { IsCronExpression } from '../../../common/decorators/is-cron-expression.decorator';
import { AnalysisTaskDto } from './analysis-task.dto';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateJobDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @Transform(trim)
  @IsString()
  @MaxLength(MAX_CRON_EXPRESSION_LENGTH)
  @IsCronExpression()
  cronExpression: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_JOB_TASKS)
  @ValidateNested({ each: true })
  @Type(() => AnalysisTaskDto)
  tasks: AnalysisTaskDto[];
}
