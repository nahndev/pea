import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import type { Subject } from '../../generated/client';
import type { SubjectSource } from './subject';

@Injectable()
export class SubjectsRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async createMany(subjects: SubjectSource[]): Promise<number> {
    const { count } = await this.prismaService.subject.createMany({ data: subjects, skipDuplicates: true });
    await this.fillMissingSummaries(subjects);
    return count;
  }

  /** Subjects saved before they had a summary */
  private async fillMissingSummaries(subjects: SubjectSource[]): Promise<void> {
    const missing = await this.prismaService.subject.findMany({
      where: { uuid: { in: subjects.map(({ uuid }) => uuid) }, name: '' },
      select: { uuid: true },
    });
    if (!missing.length) return;

    const byUuid = new Map(subjects.map((subject) => [subject.uuid, subject]));
    await this.prismaService.$transaction(
      missing.flatMap(({ uuid }) => {
        const source = byUuid.get(uuid);
        return source ? [this.prismaService.subject.update({ where: { uuid }, data: { name: source.name, context: source.context } })] : [];
      }),
    );
  }

  findByMetric(metricId: string): Promise<Subject[]> {
    return this.prismaService.subject.findMany({
      where: { results: { some: { metricId } } },
      orderBy: [{ description: 'asc' }, { uuid: 'asc' }],
    });
  }

  findByAnalysisResult(analysisResultId: string): Promise<Subject[]> {
    return this.prismaService.subject.findMany({
      where: { results: { some: { analysisResultId } } },
      orderBy: [{ description: 'asc' }, { uuid: 'asc' }],
    });
  }
}
