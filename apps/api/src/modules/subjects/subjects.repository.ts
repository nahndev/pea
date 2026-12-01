import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import type { Prisma } from '../../generated/client';
import { SUBJECT_SELECT, type SubjectRecord, type SubjectSource } from './subject';

@Injectable()
export class SubjectsRepository {
  constructor(private readonly prismaService: PrismaService) {}

  /** Parts must be in `subjects` too */
  async createMany(subjects: (SubjectSource & { dimensionId?: string })[]): Promise<number> {
    const { count } = await this.prismaService.subject.createMany({
      data: subjects.map(({ uuid, type, description, name, qualifier, dimensionId }) => ({ uuid, type, description, name, qualifier, dimensionId })),
      skipDuplicates: true,
    });
    const parts = subjects.flatMap(({ uuid, parts = [] }) => parts.map((part, position) => ({ subjectUuid: uuid, position, partUuid: part.uuid })));
    if (parts.length) await this.prismaService.subjectPart.createMany({ data: parts, skipDuplicates: true });
    await this.fillMissingSummaries(subjects);
    await this.fillMissingDimensions(subjects);
    return count;
  }

  /** Dimension subjects saved before they were linked to their dimension */
  private async fillMissingDimensions(subjects: (SubjectSource & { dimensionId?: string })[]): Promise<void> {
    const withDimension = subjects.filter(({ dimensionId }) => dimensionId);
    if (!withDimension.length) return;
    const missing = await this.prismaService.subject.findMany({
      where: { uuid: { in: withDimension.map(({ uuid }) => uuid) }, dimensionId: null },
      select: { uuid: true },
    });
    if (!missing.length) return;

    const dimensionIdOf = new Map(withDimension.map(({ uuid, dimensionId }) => [uuid, dimensionId]));
    await this.prismaService.$transaction(
      missing.map(({ uuid }) => this.prismaService.subject.update({ where: { uuid }, data: { dimensionId: dimensionIdOf.get(uuid) } })),
    );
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
        return source ? [this.prismaService.subject.update({ where: { uuid }, data: { name: source.name, qualifier: source.qualifier } })] : [];
      }),
    );
  }

  findByMetric(metricId: string): Promise<SubjectRecord[]> {
    return this.findMeasured({ metricId });
  }

  findByAnalysisResult(analysisResultId: string): Promise<SubjectRecord[]> {
    return this.findMeasured({ analysisResultId });
  }

  /** Subjects of the matching results, and the parts of those that are composite */
  private findMeasured(results: Prisma.MetricResultWhereInput): Promise<SubjectRecord[]> {
    return this.prismaService.subject.findMany({
      where: { OR: [{ results: { some: results } }, { composites: { some: { subject: { results: { some: results } } } } }] },
      orderBy: [{ type: 'asc' }, { description: 'asc' }, { uuid: 'asc' }],
      select: SUBJECT_SELECT,
    });
  }
}
