import { LOOKUP_KEY_PATTERN, MAX_LOOKUP_DISPLAY_LENGTH, MAX_LOOKUP_KEY_LENGTH, MAX_LOOKUP_VALUE_LENGTH } from '@tomato/constants';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateLookupDto {
  @Transform(trim)
  @IsString()
  @Matches(LOOKUP_KEY_PATTERN)
  @MaxLength(MAX_LOOKUP_KEY_LENGTH)
  key: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_LOOKUP_VALUE_LENGTH)
  value: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_LOOKUP_DISPLAY_LENGTH)
  display: string;
}
