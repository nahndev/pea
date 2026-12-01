import type { MetricType } from '@tomato/constants';
import type { DimensionValue, SubjectView } from '@tomato/types';
import { dimensionToken } from '@/shared/lib/dimensions';
import { expandSubject } from '@/shared/lib/subject';
import { METRIC_LABEL } from './metrics.constants';

/** Same format as `MetricTrendSeries.key` returned by the API. */
export const metricSeriesKey = (metricId: string, subject: SubjectView | null) => `${metricId}:${subject?.uuid ?? ''}`;

export const metricSeriesLabel = (type: MetricType, subject: SubjectView | null) =>
  subject ? `${METRIC_LABEL[type]} · ${expandSubject(subject)}` : METRIC_LABEL[type];

/** `<metric> · <subject> · [dimension:<type>:<value>]`, one value of a result's breakdown */
export const metricBreakdownLabel = (type: MetricType, subject: SubjectView | null, dimension: DimensionValue) =>
  `${metricSeriesLabel(type, subject)} · ${dimensionToken(dimension)}`;
