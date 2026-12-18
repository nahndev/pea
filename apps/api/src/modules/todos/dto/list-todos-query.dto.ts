import { IsDateString, IsOptional } from 'class-validator';

export class ListTodosQueryDto {
  /** Inclusive, on the start, created or completed time; open todos are always kept */
  @IsOptional()
  @IsDateString()
  from?: string;

  /** Exclusive */
  @IsOptional()
  @IsDateString()
  to?: string;
}
