import { JobHistoryStatus } from '@tomato/constants';
import { IsDateString, IsIn, IsOptional, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class ListJobHistoriesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID()
  jobId?: string;

  @IsOptional()
  @IsIn(Object.values(JobHistoryStatus))
  status?: JobHistoryStatus;

  /** Started at or after, ISO 8601 */
  @IsOptional()
  @IsDateString()
  from?: string;

  /** Started before, ISO 8601 */
  @IsOptional()
  @IsDateString()
  to?: string;
}
