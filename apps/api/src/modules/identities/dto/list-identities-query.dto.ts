import { IdentitySortField, IdentityType } from '@tomato/constants';
import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { IsOrdering } from '../../../common/decorators/is-ordering.decorator';
import type { Ordering } from '../../../common/sort/sort';

export class ListIdentitiesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(Object.values(IdentityType))
  type?: IdentityType;

  @IsOrdering(IdentitySortField)
  ordering?: Ordering<IdentitySortField>;
}
