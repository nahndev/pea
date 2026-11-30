import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RESOURCE_INCLUDE, type ResourceWithTasks } from './resources.types';

@Injectable()
export class ResourcesRepository {
  constructor(private readonly prismaService: PrismaService) {}

  findAll(): Promise<ResourceWithTasks[]> {
    return this.prismaService.resource.findMany({ orderBy: [{ name: 'asc' }, { id: 'asc' }], include: RESOURCE_INCLUDE });
  }

  findById(id: string): Promise<ResourceWithTasks | null> {
    return this.prismaService.resource.findUnique({ where: { id }, include: RESOURCE_INCLUDE });
  }

  async exists(id: string): Promise<boolean> {
    return (await this.prismaService.resource.count({ where: { id } })) > 0;
  }

  create(data: Prisma.ResourceCreateInput): Promise<ResourceWithTasks> {
    return this.prismaService.resource.create({ data, include: RESOURCE_INCLUDE });
  }

  update(id: string, data: Prisma.ResourceUpdateInput): Promise<ResourceWithTasks> {
    return this.prismaService.resource.update({ where: { id }, data, include: RESOURCE_INCLUDE });
  }

  async delete(id: string): Promise<void> {
    await this.prismaService.resource.delete({ where: { id } });
  }
}
