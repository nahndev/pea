import { Injectable } from '@nestjs/common';
import { AnalysisSchema, DIMENSION_VALUE_PATTERN, DimensionType, SubjectType } from '@tomato/constants';
import type { Metric } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { queryRows } from '../../../files/duckdb-query';
import { FRONTEND_PAGE_COLUMN, frontendPageLoads } from '../../../files/frontend-page-loads';
import { DIMENSIONS_COLUMN, dimensionValues } from '../../../files/log-dimensions';
import { createCompositeSubject, createDimensionSubject, createSubject } from '../../../subjects/subject';
import { MAX_TENANT_PAGE_SUBJECTS, TENANT_PAGE_METRIC_BY_TYPE } from '../../metrics.constants';
import type { MetricHandler, MetricMeasurement } from '../metric-handler.types';

const TENANT = `json_extract_string(${DIMENSIONS_COLUMN}, '$.${DimensionType.TENANT}')`;

/** A page on a tenant: one result per page × tenant, its subject a composite of the page and the tenant */
@Injectable()
export class TenantPageHandler implements MetricHandler {
  async handle(metric: Metric, context: AnalysisContext): Promise<MetricMeasurement[]> {
    if (context.schema !== AnalysisSchema.FRONTEND) return [];
    const definition = TENANT_PAGE_METRIC_BY_TYPE.get(metric.type);
    if (!definition) return [];

    const source = frontendPageLoads(context.logPath);
    const where = [
      `${FRONTEND_PAGE_COLUMN} IS NOT NULL`,
      `regexp_full_match(${TENANT}, '${DIMENSION_VALUE_PATTERN.source}', 'i')`,
      ...(definition.where ? [definition.where] : []),
    ].join(' AND ');
    const rows = await queryRows(`
      SELECT * FROM (
        SELECT ${TENANT} AS tenant, ${FRONTEND_PAGE_COLUMN} AS page, count(*) AS loads, ${definition.aggregate} AS value
        FROM ${source}
        WHERE ${where}
        GROUP BY ALL
      )
      WHERE loads >= ${definition.minLoads} AND value IS NOT NULL
      ORDER BY value DESC, tenant ASC, page ASC
      LIMIT ${MAX_TENANT_PAGE_SUBJECTS}
    `);

    const dimensions = await dimensionValues({ source, groupBy: `${TENANT} || ' ' || ${FRONTEND_PAGE_COLUMN}`, where });
    return rows.map((row) => ({
      subject: createCompositeSubject([
        createSubject(SubjectType.PAGE, String(row.page)),
        createDimensionSubject({ type: DimensionType.TENANT, value: String(row.tenant) }),
      ]),
      value: Number(row.value),
      dimensions: dimensions.get(`${String(row.tenant)} ${String(row.page)}`),
    }));
  }
}
