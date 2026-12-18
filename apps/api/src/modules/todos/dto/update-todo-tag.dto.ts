import { PartialType } from '@nestjs/swagger';
import { CreateTodoTagDto } from './create-todo-tag.dto';

export class UpdateTodoTagDto extends PartialType(CreateTodoTagDto) {}
