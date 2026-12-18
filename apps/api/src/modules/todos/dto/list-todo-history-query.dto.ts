import { IsDateString } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class ListTodoHistoryQueryDto extends PaginationQueryDto {
  /** Todos completed before it (exclusive) */
  @IsDateString()
  before: string;
}
