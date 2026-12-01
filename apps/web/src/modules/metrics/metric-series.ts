import type { MetricType } from '@tomato/constants';
import type { SubjectView } from '@tomato/types';
import { METRIC_CONTEXT_LABEL, METRIC_LABEL } from './metrics.constants';

/** Same format as `MetricTrendSeries.key` returned by the API. */
export const metricSeriesKey = (metricId: string, subject: SubjectView | null) => `${metricId}:${subject?.uuid ?? ''}`;

export const metricSeriesLabel = (type: MetricType, subject: SubjectView | null, resolve: (text: string) => string = (text) => text) => {
  if (!subject) return METRIC_LABEL[type];
  const contextLabel = METRIC_CONTEXT_LABEL[type];
  const description = resolve(subject.description);
  return contextLabel ? `${contextLabel} of ${description}` : `${METRIC_LABEL[type]} · ${description}`;
};
