import { TODO_TITLE_MAX_LENGTH } from '@tomato/constants';
import { Transform } from 'class-transformer';
import { IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateTodoDto {
  /** The line as typed */
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(TODO_TITLE_MAX_LENGTH)
  raw: string;

  /** `raw` without its time info */
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(TODO_TITLE_MAX_LENGTH)
  title: string;

  @IsOptional()
  @IsDateString()
  startAt?: string;
}
