import { JobHistoryStatus } from '@tomato/constants';
import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class ListJobHistoriesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID()
  jobId?: string;

  @IsOptional()
  @IsIn(Object.values(JobHistoryStatus))
  status?: JobHistoryStatus;
}
