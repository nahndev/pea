import type {
  AnalysisSchema,
  DimensionType,
  MetricConditionAggregate,
  MetricConditionOperator,
  MetricEvaluationStatus,
  MetricType,
  MetricUnit,
  SubjectType,
} from '@tomato/constants';

/** One id of a dimension type in a fact: its log lines and, for a metric result, their own measure */
export interface DimensionValue {
  type: DimensionType;
  value: string;
  count: number;
  measure?: number;
}

export interface SubjectView {
  uuid: string;
  type: SubjectType;
  description: string;
  /** Short name, e.g. `SELECT users` */
  name: string;
  /** Short qualifier of `name`, may be empty */
  qualifier: string;
  /** Parts of a `COMPOSITE` subject, in order; its description has one `[subject:<uuid>]` per part */
  parts?: SubjectView[];
}

export interface MetricView {
  id: string;
  schema: AnalysisSchema;
  type: MetricType;
  unit: MetricUnit;
  description: string;
  isActive: boolean;
  /** Shown as a summary card on the analysis metrics */
  isCard: boolean;
  /** Default line of the trend chart */
  isTrend: boolean;
  /** Subject uuids; empty means every subject */
  include: string[];
  /** Subject uuids that are never measured */
  exclude: string[];
}

export interface MetricEvaluationView {
  status: MetricEvaluationStatus;
  aggregate: MetricConditionAggregate;
  /** Aggregate of the passed history the value was compared with; null without an aggregate */
  baseline: number | null;
  operator: MetricConditionOperator;
  threshold: number;
}

export interface MetricResultView {
  id: string;
  value: number;
  subject: SubjectView | null;
  dimensions: DimensionValue[];
  metric: { id: string; type: MetricType; unit: MetricUnit; description: string };
  evaluations: MetricEvaluationView[];
}

export interface MetricSummaryView {
  type: MetricType;
  unit: MetricUnit;
  worstValue: number;
  gateStatus: MetricEvaluationStatus | null;
  limit: { operator: MetricConditionOperator; threshold: number } | null;
}

export interface MetricResultFilterOptions {
  metricTypes: MetricType[];
  subjects: SubjectView[];
  /** Dimension values of the results, counts summed */
  dimensions: DimensionValue[];
}

export interface MetricTrendSeries {
  /** `<metric id>:<subject uuid>` (empty without a subject); the key used in `MetricTrendPoint.values` */
  key: string;
  metric: { id: string; type: MetricType; unit: MetricUnit; description: string };
  subject: SubjectView | null;
}

export interface MetricTrendPoint {
  analysisId: string;
  createdAt: string;
  title: string;
  values: Record<string, number>;
}

export interface MetricTrend {
  series: MetricTrendSeries[];
  points: MetricTrendPoint[];
}

export interface MetricHistoryItemView {
  id: string;
  value: number;
  createdAt: string;
  subject: SubjectView | null;
  dimensions: DimensionValue[];
  analysis: { id: string; title: string; repo: { id: string; name: string; slug: string } };
  evaluations: MetricEvaluationView[];
}
