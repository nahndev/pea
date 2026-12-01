import { DimensionSortField, DimensionType } from '@tomato/constants';
import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { IsOrdering } from '../../../common/decorators/is-ordering.decorator';
import type { Ordering } from '../../../common/sort/sort';

export class ListDimensionsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(Object.values(DimensionType))
  type?: DimensionType;

  @IsOrdering(DimensionSortField)
  ordering?: Ordering<DimensionSortField>;
}
