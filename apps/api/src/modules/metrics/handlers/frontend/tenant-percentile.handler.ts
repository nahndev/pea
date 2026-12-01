import { Injectable } from '@nestjs/common';
import { AnalysisSchema } from '@tomato/constants';
import type { Metric } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { queryRows } from '../../../files/duckdb-query';
import { FRONTEND_DURATION_COLUMN, FRONTEND_TID_COLUMN, frontendPageLoads } from '../../../files/frontend-page-loads';
import { createContextSubject } from '../../../subjects/subject';
import { PERCENTILE_BY_METRIC_TYPE } from '../../metrics.constants';
import type { MetricHandler, MetricMeasurement } from '../metric-handler.types';

@Injectable()
export class TenantPercentileHandler implements MetricHandler {
  async handle(metric: Metric, context: AnalysisContext): Promise<MetricMeasurement[]> {
    if (context.schema !== AnalysisSchema.FRONTEND) return [];
    const percentile = PERCENTILE_BY_METRIC_TYPE.get(metric.type);
    if (percentile === undefined) return [];

    const rows = await queryRows(`
      SELECT * FROM (
        SELECT ${FRONTEND_TID_COLUMN} AS tid, quantile_cont(${FRONTEND_DURATION_COLUMN}, ${percentile}) AS value
        FROM ${frontendPageLoads(context.logPath)}
        WHERE ${FRONTEND_TID_COLUMN} IS NOT NULL
        GROUP BY ${FRONTEND_TID_COLUMN}
      )
      WHERE value IS NOT NULL
      ORDER BY value DESC, tid ASC
    `);

    return rows.map((row) => ({ subject: createContextSubject(FRONTEND_TID_COLUMN, String(row.tid)), value: Number(row.value) }));
  }
}
