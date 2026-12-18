import { HEX_COLOR_PATTERN, TODO_TAG_NAME_MAX_LENGTH, TODO_TAG_NAME_PATTERN } from '@tomato/constants';
import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength } from 'class-validator';
import { normalizeHexColor, normalizeTodoTagName } from '../todo-tag.normalize';

export class CreateTodoTagDto {
  /** Letters, digits, `_` or `-`; stored lowercase without `#` */
  @Transform(({ value }: { value: unknown }) => normalizeTodoTagName(value) ?? value)
  @IsString()
  @MaxLength(TODO_TAG_NAME_MAX_LENGTH)
  @Matches(TODO_TAG_NAME_PATTERN)
  name: string;

  @Transform(({ value }: { value: unknown }) => normalizeHexColor(value) ?? value)
  @IsString()
  @Matches(HEX_COLOR_PATTERN)
  color: string;
}
