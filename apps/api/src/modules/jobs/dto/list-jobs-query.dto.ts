import { JobSortField } from '@tomato/constants';
import { IsOrdering } from '../../../common/decorators/is-ordering.decorator';
import type { Ordering } from '../../../common/sort/sort';

export class ListJobsQueryDto {
  @IsOrdering(JobSortField)
  ordering?: Ordering<JobSortField>;
}
