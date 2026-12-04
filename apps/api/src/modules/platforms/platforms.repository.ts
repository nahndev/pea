import { Injectable } from '@nestjs/common';
import type { Platform, PlatformTemplate, Prisma } from '../../generated/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PlatformsRepository {
  constructor(private readonly prismaService: PrismaService) {}

  findAll(): Promise<Platform[]> {
    return this.prismaService.platform.findMany({ orderBy: { type: 'asc' } });
  }

  findByType(type: string): Promise<Platform | null> {
    return this.prismaService.platform.findUnique({ where: { type } });
  }

  upsert(type: string, create: Omit<Prisma.PlatformCreateInput, 'type'>, update: Prisma.PlatformUpdateInput): Promise<Platform> {
    return this.prismaService.platform.upsert({ where: { type }, create: { ...create, type }, update });
  }

  findTemplates(platformType: string): Promise<PlatformTemplate[]> {
    return this.prismaService.platformTemplate.findMany({ where: { platformType }, orderBy: { schema: 'asc' } });
  }

  upsertTemplate(platformType: string, schema: string, data: Pick<Prisma.PlatformTemplateCreateInput, 'summary' | 'description' | 'settings'>): Promise<PlatformTemplate> {
    return this.prismaService.platformTemplate.upsert({
      where: { platformType_schema: { platformType, schema } },
      create: { ...data, platformType, schema },
      update: data,
    });
  }

  async deleteTemplate(platformType: string, schema: string): Promise<void> {
    await this.prismaService.platformTemplate.deleteMany({ where: { platformType, schema } });
  }
}
