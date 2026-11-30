import { Injectable } from '@nestjs/common';
import type { AnalysisSchema } from '@tomato/constants';
import { UploadStorageService } from '../files/upload-storage.service';
import type { AnalysisContext, AnalysisWithData } from './analyses.types';

@Injectable()
export class AnalysisContextFactory {
  constructor(private readonly uploadStorageService: UploadStorageService) {}

  create(analysis: AnalysisWithData): AnalysisContext {
    return { schema: analysis.schema as AnalysisSchema, logPath: this.uploadStorageService.resolve(analysis.apiData?.path ?? null) };
  }
}
