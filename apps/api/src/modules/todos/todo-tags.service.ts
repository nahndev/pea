import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ErrorCode } from '@tomato/constants';
import type { CurrentUser, TodoTagView } from '@tomato/types';
import { Prisma, type TodoTag } from '../../generated/client';
import type { CreateTodoTagDto } from './dto/create-todo-tag.dto';
import type { UpdateTodoTagDto } from './dto/update-todo-tag.dto';
import { TodosRepository } from './todos.repository';

const UNIQUE_VIOLATION_CODE = 'P2002';

const toTodoTagView = ({ id, name, color, createdAt, updatedAt }: TodoTag): TodoTagView => ({
  id,
  name,
  color,
  createdAt: createdAt.toISOString(),
  updatedAt: updatedAt.toISOString(),
});

const toConflict = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === UNIQUE_VIOLATION_CODE
    ? new ConflictException({ code: ErrorCode.TODO_TAG_ALREADY_EXISTS })
    : error;

/** The current user's own tags; a todo's tags are the `#name` words of its title */
@Injectable()
export class TodoTagsService {
  constructor(private readonly todosRepository: TodosRepository) {}

  async list(user: CurrentUser): Promise<TodoTagView[]> {
    return (await this.todosRepository.findTags(user.id)).map(toTodoTagView);
  }

  async create(user: CurrentUser, { name, color }: CreateTodoTagDto): Promise<TodoTagView> {
    try {
      return toTodoTagView(await this.todosRepository.createTag({ ownerId: user.id, name, color }));
    } catch (error) {
      throw toConflict(error);
    }
  }

  async update(user: CurrentUser, id: string, { name, color }: UpdateTodoTagDto): Promise<TodoTagView> {
    if (!(await this.todosRepository.findTagById(user.id, id))) throw new NotFoundException({ code: ErrorCode.TODO_TAG_NOT_FOUND });
    try {
      return toTodoTagView(await this.todosRepository.updateTag(id, { name, color }));
    } catch (error) {
      throw toConflict(error);
    }
  }
}
