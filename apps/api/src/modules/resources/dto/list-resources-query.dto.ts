import { ResourceSortField } from '@tomato/constants';
import { IsOrdering } from '../../../common/decorators/is-ordering.decorator';
import type { Ordering } from '../../../common/sort/sort';

export class ListResourcesQueryDto {
  @IsOrdering(ResourceSortField)
  ordering?: Ordering<ResourceSortField>;
}
