import { Injectable } from '@nestjs/common';
import { AnalysisSchema, SubjectType } from '@tomato/constants';
import type { Metric } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { queryRows } from '../../../files/duckdb-query';
import { FRONTEND_DURATION_COLUMN, FRONTEND_PAGE_COLUMN, FRONTEND_TID_COLUMN, frontendPageLoads } from '../../../files/frontend-page-loads';
import { createCompositeSubject, createContextSubject, createSubject } from '../../../subjects/subject';
import { MAX_TENANT_PAGE_SUBJECTS, MIN_TENANT_PAGE_LOADS, PAGE_LOAD_FILTER_BY_METRIC_TYPE, PERCENTILE_BY_METRIC_TYPE } from '../../metrics.constants';
import type { MetricHandler, MetricMeasurement } from '../metric-handler.types';

/** Percentile per tenant and page, as a composite subject of the tenant and the page */
@Injectable()
export class TenantPagePercentileHandler implements MetricHandler {
  async handle(metric: Metric, context: AnalysisContext): Promise<MetricMeasurement[]> {
    if (context.schema !== AnalysisSchema.FRONTEND) return [];
    const percentile = PERCENTILE_BY_METRIC_TYPE.get(metric.type);
    const filter = PAGE_LOAD_FILTER_BY_METRIC_TYPE.get(metric.type);
    if (percentile === undefined || filter === undefined) return [];

    const rows = await queryRows(`
      SELECT ${FRONTEND_TID_COLUMN} AS tid, ${FRONTEND_PAGE_COLUMN} AS page, quantile_cont(${FRONTEND_DURATION_COLUMN}, ${percentile}) AS value
      FROM ${frontendPageLoads(context.logPath)}
      WHERE ${FRONTEND_TID_COLUMN} IS NOT NULL AND ${FRONTEND_PAGE_COLUMN} IS NOT NULL AND ${filter}
      GROUP BY ${FRONTEND_TID_COLUMN}, ${FRONTEND_PAGE_COLUMN}
      HAVING count(${FRONTEND_DURATION_COLUMN}) >= ${MIN_TENANT_PAGE_LOADS}
      ORDER BY value DESC, tid ASC, page ASC
      LIMIT ${MAX_TENANT_PAGE_SUBJECTS}
    `);

    return rows.map((row) => ({
      subject: createCompositeSubject([createContextSubject(FRONTEND_TID_COLUMN, String(row.tid)), createSubject(SubjectType.PAGE, String(row.page))]),
      value: Number(row.value),
    }));
  }
}
