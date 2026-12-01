import type { AnalysisSchema } from '@tomato/constants';
import type { Prisma } from '../../generated/client';
import type { SUBJECT_SELECT } from '../subjects/subject';
import type { LogFileField } from './analyses.constants';

const LATEST_RESULT_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] satisfies Prisma.AnalysisResultOrderByWithRelationInput[];

export const LATEST_RESULT_INCLUDE = {
  results: {
    orderBy: LATEST_RESULT_ORDER,
    take: 1,
    include: { metricResults: { select: { evaluations: { select: { status: true } } } } },
  },
} satisfies Prisma.AnalysisInclude;

export const LATEST_RESULT_ORDER_BY = LATEST_RESULT_ORDER;

export const ANALYSIS_DATA_INCLUDE = {
  apiData: true,
} satisfies Prisma.AnalysisInclude;

export type AnalysisWithData = Prisma.AnalysisGetPayload<{ include: typeof ANALYSIS_DATA_INCLUDE }>;

export type AnalysisWithLatestResult = Prisma.AnalysisGetPayload<{ include: typeof LATEST_RESULT_INCLUDE }>;

export type AnalysisDetailRecord = Prisma.AnalysisGetPayload<{
  include: typeof LATEST_RESULT_INCLUDE & typeof ANALYSIS_DATA_INCLUDE & { repo: true };
}>;

export type AnalysisTrendRecord = Prisma.AnalysisGetPayload<{
  select: {
    id: true;
    createdAt: true;
    title: true;
    results: {
      select: {
        metricResults: {
          select: {
            value: true;
            subject: { select: typeof SUBJECT_SELECT };
            metric: { select: { id: true; type: true; unit: true; description: true } };
          };
        };
      };
    };
  };
}>;

/** Uploaded files by multipart field */
export type UploadedLogFiles = Partial<Record<LogFileField, Express.Multer.File[]>>;

export interface MetricTrendPick {
  metricId: string;
  subjectUuid: string | null;
}

/** What rule and metric handlers read from an analysis, built once per run */
export interface AnalysisContext {
  schema: AnalysisSchema;
  /** Absolute path of the uploaded log: api_metric, bug_log for `BUG`, frontend_metric for `FRONTEND` or n_plus_one_log for `N_PLUS_ONE` */
  logPath: string;
}

export interface AnalysisFromFileData {
  repoId: string;
  schema: AnalysisSchema;
  title: string;
  addOn: string | null;
}
