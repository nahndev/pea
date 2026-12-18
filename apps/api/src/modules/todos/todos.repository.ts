import { Injectable } from '@nestjs/common';
import type { Prisma, Todo, TodoTag } from '../../generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { TodoRange, TodoUpdate } from './todos.types';

@Injectable()
export class TodosRepository {
  constructor(private readonly prismaService: PrismaService) {}

  /** Open todos are kept whatever the range; sorted by start time (none last), then creation */
  findMany(ownerId: string, { from, to }: TodoRange): Promise<Todo[]> {
    const range = from || to ? { gte: from, lt: to } : null;
    const where: Prisma.TodoWhereInput = range ? { ownerId, OR: [{ startAt: range }, { createdAt: range }, { completedAt: range }, { completedAt: null }] } : { ownerId };
    return this.prismaService.todo.findMany({ where, orderBy: [{ startAt: { sort: 'asc', nulls: 'last' } }, { createdAt: 'asc' }] });
  }

  async findCompletedBefore(ownerId: string, before: Date, limit: number, offset: number): Promise<{ items: Todo[]; total: number }> {
    const where: Prisma.TodoWhereInput = { ownerId, completedAt: { lt: before } };
    const [items, total] = await this.prismaService.$transaction([
      this.prismaService.todo.findMany({ where, orderBy: [{ completedAt: 'desc' }, { id: 'asc' }], take: limit, skip: offset }),
      this.prismaService.todo.count({ where }),
    ]);
    return { items, total };
  }

  findById(ownerId: string, id: string): Promise<Todo | null> {
    return this.prismaService.todo.findFirst({ where: { id, ownerId } });
  }

  create(data: { ownerId: string; raw: string; title: string; startAt: Date | null }): Promise<Todo> {
    return this.prismaService.todo.create({ data });
  }

  update(id: string, data: TodoUpdate): Promise<Todo> {
    return this.prismaService.todo.update({ where: { id }, data });
  }

  async delete(id: string): Promise<void> {
    await this.prismaService.todo.delete({ where: { id } });
  }

  findTags(ownerId: string): Promise<TodoTag[]> {
    return this.prismaService.todoTag.findMany({ where: { ownerId }, orderBy: { name: 'asc' } });
  }

  findTagById(ownerId: string, id: string): Promise<TodoTag | null> {
    return this.prismaService.todoTag.findFirst({ where: { id, ownerId } });
  }

  createTag(data: { ownerId: string; name: string; color: string }): Promise<TodoTag> {
    return this.prismaService.todoTag.create({ data });
  }

  updateTag(id: string, data: { name?: string; color?: string }): Promise<TodoTag> {
    return this.prismaService.todoTag.update({ where: { id }, data });
  }
}
