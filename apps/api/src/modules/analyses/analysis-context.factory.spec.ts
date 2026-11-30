import { AnalysisSchema } from '@tomato/constants';
import type { UploadStorageService } from '../files/upload-storage.service';
import { AnalysisContextFactory } from './analysis-context.factory';
import type { AnalysisWithData } from './analyses.types';

describe('AnalysisContextFactory', () => {
  const uploadStorageService = { resolve: (path: string | null) => `/uploads/${path}` };
  const analysisContextFactory = new AnalysisContextFactory(uploadStorageService as unknown as UploadStorageService);

  it('resolves the log of a file analysis', () => {
    const analysis = { schema: AnalysisSchema.API, apiData: { path: 'p-1' } } as AnalysisWithData;

    expect(analysisContextFactory.create(analysis)).toEqual({ schema: AnalysisSchema.API, logPath: '/uploads/p-1' });
  });
});
