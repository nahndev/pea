import { Injectable } from '@nestjs/common';
import type { Platform, Prisma } from '../../generated/client';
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
}
