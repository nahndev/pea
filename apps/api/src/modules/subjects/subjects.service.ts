import { Injectable } from '@nestjs/common';
import type { SubjectView } from '@tomato/types';
import { type SubjectSource, toSubjectView } from './subject';
import { DimensionsService, dimensionKey } from '../dimensions/dimensions.service';
import { SubjectsRepository } from './subjects.repository';

@Injectable()
export class SubjectsService {
  constructor(
    private readonly subjectsRepository: SubjectsRepository,
    private readonly dimensionsService: DimensionsService,
  ) {}

  async createMany(subjects: SubjectSource[]): Promise<number> {
    const all = subjects.flatMap((subject) => [...(subject.parts ?? []), subject]);
    const unique = [...new Map(all.map((subject) => [subject.uuid, subject])).values()];
    if (!unique.length) return 0;
    const dimensionIds = await this.dimensionsService.save(unique.flatMap(({ dimension }) => (dimension ? [dimension] : [])));
    return this.subjectsRepository.createMany(
      unique.map((subject) => (subject.dimension ? { ...subject, dimensionId: dimensionIds.get(dimensionKey(subject.dimension)) } : subject)),
    );
  }

  async findByMetric(metricId: string): Promise<SubjectView[]> {
    const subjects = await this.subjectsRepository.findByMetric(metricId);
    return subjects.map(toSubjectView);
  }

  async findByAnalysisResult(analysisResultId: string): Promise<SubjectView[]> {
    const subjects = await this.subjectsRepository.findByAnalysisResult(analysisResultId);
    return subjects.map(toSubjectView);
  }
}
