import { LogSourceSortField } from '@tomato/constants';
import { IsOrdering } from '../../../common/decorators/is-ordering.decorator';
import type { Ordering } from '../../../common/sort/sort';

export class ListLogSourcesQueryDto {
  @IsOrdering(LogSourceSortField)
  ordering?: Ordering<LogSourceSortField>;
}
