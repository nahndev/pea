import { Injectable } from '@nestjs/common';
import type { SpeedTestResult } from '../../generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { SpeedTestMeasure, SpeedTestRunWithResults } from './network.types';

const RUN_INCLUDE = { user: { select: { id: true, name: true, username: true } }, results: { orderBy: { createdAt: 'asc' } } } as const;

@Injectable()
export class NetworkRepository {
  constructor(private readonly prismaService: PrismaService) {}

  createRun(data: { sizeMb: number; userId: string }): Promise<SpeedTestRunWithResults> {
    return this.prismaService.speedTestRun.create({ data, include: RUN_INCLUDE });
  }

  findRunWithResults(id: string): Promise<SpeedTestRunWithResults | null> {
    return this.prismaService.speedTestRun.findUnique({ where: { id }, include: RUN_INCLUDE });
  }

  /** Latest first */
  async findRunPage(limit: number, offset: number): Promise<{ items: SpeedTestRunWithResults[]; total: number }> {
    const [items, total] = await this.prismaService.$transaction([
      this.prismaService.speedTestRun.findMany({ include: RUN_INCLUDE, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: limit, skip: offset }),
      this.prismaService.speedTestRun.count(),
    ]);
    return { items, total };
  }

  /** Testing a location again in the same run replaces its result */
  saveResult(runId: string, location: string, url: string, measure: SpeedTestMeasure): Promise<SpeedTestResult> {
    const data = { url, ...measure, bytes: toBigInt(measure.bytes), bytesPerSecond: toBigInt(measure.bytesPerSecond), steadyBytesPerSecond: toBigInt(measure.steadyBytesPerSecond) };
    return this.prismaService.speedTestResult.upsert({ where: { runId_location: { runId, location } }, create: { runId, location, ...data }, update: { ...data, createdAt: new Date() } });
  }
}

const toBigInt = (value: number | null) => (value === null ? null : BigInt(value));
