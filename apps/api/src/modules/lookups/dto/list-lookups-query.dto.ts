import { LookupSortField } from '@tomato/constants';
import { IsOrdering } from '../../../common/decorators/is-ordering.decorator';
import type { Ordering } from '../../../common/sort/sort';

export class ListLookupsQueryDto {
  @IsOrdering(LookupSortField)
  ordering?: Ordering<LookupSortField>;
}
