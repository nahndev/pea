import {
  LOG_FILE_PATTERN,
  LogSourceType,
  MAX_LOG_FILE_PATTERN_LENGTH,
  MAX_LOG_FORMAT_LENGTH,
  PHP_DATE_FORMAT_PATTERN,
} from '@tomato/constants';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateLogSourceDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsIn(Object.values(LogSourceType))
  type: LogSourceType;

  @Transform(trim)
  @IsString()
  @Matches(LOG_FILE_PATTERN)
  @MaxLength(MAX_LOG_FILE_PATTERN_LENGTH)
  filePattern: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Matches(PHP_DATE_FORMAT_PATTERN)
  @MaxLength(MAX_LOG_FORMAT_LENGTH)
  dateFormat?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Matches(PHP_DATE_FORMAT_PATTERN)
  @MaxLength(MAX_LOG_FORMAT_LENGTH)
  timeFormat?: string;
}
