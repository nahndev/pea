import { MAX_DIMENSION_ALIAS_LENGTH } from '@tomato/constants';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';

/** Trimmed; empty clears the alias */
const toAlias = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() || null : value);

export class UpdateDimensionDto {
  @IsOptional()
  @Transform(toAlias)
  @IsString()
  @MaxLength(MAX_DIMENSION_ALIAS_LENGTH)
  alias: string | null;
}
