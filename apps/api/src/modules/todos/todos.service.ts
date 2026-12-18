import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ErrorCode } from '@tomato/constants';
import type { CurrentUser, Paginated, TodoView } from '@tomato/types';
import type { Todo } from '../../generated/client';
import type { CreateTodoDto } from './dto/create-todo.dto';
import type { ListTodoHistoryQueryDto } from './dto/list-todo-history-query.dto';
import type { ListTodosQueryDto } from './dto/list-todos-query.dto';
import type { UpdateTodoDto } from './dto/update-todo.dto';
import { TodosRepository } from './todos.repository';
import type { TodoUpdate } from './todos.types';

export const toTodoView = ({ id, raw, title, startAt, completedAt, createdAt, updatedAt }: Todo): TodoView => ({
  id,
  raw,
  title,
  startAt: startAt?.toISOString() ?? null,
  completedAt: completedAt?.toISOString() ?? null,
  createdAt: createdAt.toISOString(),
  updatedAt: updatedAt.toISOString(),
});

/** The current user's own todos; another user's todo is not found */
@Injectable()
export class TodosService {
  constructor(private readonly todosRepository: TodosRepository) {}

  async list(user: CurrentUser, { from, to }: ListTodosQueryDto): Promise<TodoView[]> {
    const range = { from: from ? new Date(from) : undefined, to: to ? new Date(to) : undefined };
    if (range.from && range.to && range.to <= range.from) throw new BadRequestException({ code: ErrorCode.BAD_REQUEST });
    return (await this.todosRepository.findMany(user.id, range)).map(toTodoView);
  }

  async history(user: CurrentUser, { before, limit, offset }: ListTodoHistoryQueryDto): Promise<Paginated<TodoView>> {
    const { items, total } = await this.todosRepository.findCompletedBefore(user.id, new Date(before), limit, offset);
    return { items: items.map(toTodoView), total };
  }

  async create(user: CurrentUser, { raw, title, startAt }: CreateTodoDto): Promise<TodoView> {
    return toTodoView(await this.todosRepository.create({ ownerId: user.id, raw, title, startAt: startAt ? new Date(startAt) : null }));
  }

  /** A completed todo is only reopened, never edited */
  async update(user: CurrentUser, id: string, { raw, title, startAt, isCompleted }: UpdateTodoDto): Promise<TodoView> {
    const todo = await this.findOwn(user, id);
    const isEditing = raw !== undefined || title !== undefined || startAt !== undefined;
    if (isEditing && todo.completedAt && isCompleted !== false) throw new ConflictException({ code: ErrorCode.TODO_COMPLETED });

    const data: TodoUpdate = { raw, title };
    if (startAt !== undefined) data.startAt = startAt ? new Date(startAt) : null;
    if (isCompleted !== undefined) data.completedAt = isCompleted ? new Date() : null;
    return toTodoView(await this.todosRepository.update(id, data));
  }

  async remove(user: CurrentUser, id: string): Promise<void> {
    await this.findOwn(user, id);
    await this.todosRepository.delete(id);
  }

  private async findOwn(user: CurrentUser, id: string): Promise<Todo> {
    const todo = await this.todosRepository.findById(user.id, id);
    if (!todo) throw new NotFoundException({ code: ErrorCode.TODO_NOT_FOUND });
    return todo;
  }
}
