import { MAX_CRON_EXPRESSION_LENGTH } from '@tomato/constants';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { IsCronExpression } from '../../../common/decorators/is-cron-expression.decorator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class JobCronTriggerDto {
  @Transform(trim)
  @IsString()
  @MaxLength(MAX_CRON_EXPRESSION_LENGTH)
  @IsCronExpression()
  cronExpression: string;

  /** Defaults to `true` */
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
