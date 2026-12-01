import type { DimensionCount } from '../../dimensions/dimensions.types';
import type { Metric } from '../../../generated/client';
import type { AnalysisContext } from '../../analyses/analyses.types';
import type { SubjectSource } from '../../subjects/subject';

export interface MetricMeasurement {
  value: number;
  subject?: SubjectSource;
  dimensions?: DimensionCount[];
}

export interface MetricHandler {
  handle(metric: Metric, context: AnalysisContext, analysisResultId: string): Promise<MetricMeasurement[]>;
}
