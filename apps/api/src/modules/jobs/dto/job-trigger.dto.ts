import { JobTriggerType, MAX_CRON_EXPRESSION_LENGTH } from '@tomato/constants';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';
import { IsCronExpression } from '../../../common/decorators/is-cron-expression.decorator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class JobTriggerDto {
  @IsIn(Object.values(JobTriggerType))
  type: JobTriggerType;

  /** `CRON` only */
  @ValidateIf(({ type }: JobTriggerDto) => type === JobTriggerType.CRON)
  @Transform(trim)
  @IsString()
  @MaxLength(MAX_CRON_EXPRESSION_LENGTH)
  @IsCronExpression()
  cronExpression?: string;

  /** Defaults to `true` */
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
