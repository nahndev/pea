import { DIMENSION_VALUE_PATTERN, DimensionType, MAX_LOOKUP_DISPLAY_LENGTH } from '@tomato/constants';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateLookupDto {
  @IsIn(Object.values(DimensionType))
  type: DimensionType;

  @Transform(trim)
  @IsString()
  @Matches(DIMENSION_VALUE_PATTERN)
  value: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_LOOKUP_DISPLAY_LENGTH)
  display: string;
}
