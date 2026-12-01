import { Injectable } from '@nestjs/common';
import { SubjectType } from '@tomato/constants';
import type { Metric } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import {
  API_METRIC_DURATION_COLUMN,
  API_METRIC_ENDPOINT_COLUMN,
  apiMetricRequests,
} from '../../../files/api-metric-requests';
import { queryRows } from '../../../files/duckdb-query';
import { dimensionValues } from '../../../files/log-dimensions';
import { createSubject } from '../../../subjects/subject';
import { PERCENTILE_BY_METRIC_TYPE } from '../../metrics.constants';
import type { MetricHandler, MetricMeasurement } from '../metric-handler.types';

@Injectable()
export class EndpointPercentileHandler implements MetricHandler {
  async handle(metric: Metric, context: AnalysisContext): Promise<MetricMeasurement[]> {
    const percentile = PERCENTILE_BY_METRIC_TYPE.get(metric.type);
    if (percentile === undefined) return [];

    const source = apiMetricRequests(context.logPath);
    const measure = `quantile_cont(${API_METRIC_DURATION_COLUMN}, ${percentile})`;
    const rows = await queryRows(`
      SELECT ${API_METRIC_ENDPOINT_COLUMN} AS subject, ${measure} AS value
      FROM ${source}
      GROUP BY ${API_METRIC_ENDPOINT_COLUMN}
      ORDER BY value DESC, subject ASC
    `);

    const dimensions = await dimensionValues({ source, groupBy: API_METRIC_ENDPOINT_COLUMN, measure });
    return rows.map((row) => ({
      subject: createSubject(SubjectType.API, String(row.subject)),
      value: Number(row.value),
      dimensions: dimensions.get(String(row.subject)),
    }));
  }
}
