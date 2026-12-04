import type { MetricType } from '@tomato/constants';
import type { SubjectView } from '@tomato/types';
import { expandSubject } from '@/shared/lib/subject';
import { METRIC_LABEL, SERIES_LIMIT_SEPARATOR, SERIES_SEPARATOR } from './metrics.constants';

/** Same format as `MetricTrendSeries.key` returned by the API. */
export const metricSeriesKey = (metricId: string, subject: SubjectView | null) => `${metricId}:${subject?.uuid ?? ''}`;

export const metricSeriesLabel = (type: MetricType, subject: SubjectView | null) =>
  subject ? `${METRIC_LABEL[type]} · ${expandSubject(subject)}` : METRIC_LABEL[type];

export interface PickedSeries {
  key: string;
  /** Condition threshold, drawn as a dashed line */
  limit?: number;
}

/** `?series=` of the overview: `<key>~<limit>` joined by commas, the limit left out when there is none */
export const formatSeriesParam = (picked: PickedSeries[]): string =>
  picked.map(({ key, limit }) => (limit === undefined ? key : `${key}${SERIES_LIMIT_SEPARATOR}${limit}`)).join(SERIES_SEPARATOR);

export const parseSeriesParam = (param: string | undefined): PickedSeries[] =>
  (param ?? '')
    .split(SERIES_SEPARATOR)
    .filter(Boolean)
    .map((part) => {
      const [key, limit] = part.split(SERIES_LIMIT_SEPARATOR);
      const value = Number(limit);
      return limit && Number.isFinite(value) ? { key, limit: value } : { key };
    });
