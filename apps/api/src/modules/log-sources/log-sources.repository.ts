import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { LOG_SOURCE_INCLUDE, type LogSourceWithTasks } from './log-sources.types';

@Injectable()
export class LogSourcesRepository {
  constructor(private readonly prismaService: PrismaService) {}

  findAll(): Promise<LogSourceWithTasks[]> {
    return this.prismaService.logSource.findMany({ orderBy: [{ name: 'asc' }, { id: 'asc' }], include: LOG_SOURCE_INCLUDE });
  }

  findById(id: string): Promise<LogSourceWithTasks | null> {
    return this.prismaService.logSource.findUnique({ where: { id }, include: LOG_SOURCE_INCLUDE });
  }

  async exists(id: string): Promise<boolean> {
    return (await this.prismaService.logSource.count({ where: { id } })) > 0;
  }

  create(data: Prisma.LogSourceCreateInput): Promise<LogSourceWithTasks> {
    return this.prismaService.logSource.create({ data, include: LOG_SOURCE_INCLUDE });
  }

  update(id: string, data: Prisma.LogSourceUpdateInput): Promise<LogSourceWithTasks> {
    return this.prismaService.logSource.update({ where: { id }, data, include: LOG_SOURCE_INCLUDE });
  }

  async delete(id: string): Promise<void> {
    await this.prismaService.logSource.delete({ where: { id } });
  }
}
