import { OmitType, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsOptional } from 'class-validator';
import { CreateTodoDto } from './create-todo.dto';

export class UpdateTodoDto extends PartialType(OmitType(CreateTodoDto, ['startAt'] as const)) {
  /** `null` clears it */
  @IsOptional()
  @IsDateString()
  startAt?: string | null;

  @IsOptional()
  @IsBoolean()
  isCompleted?: boolean;
}
