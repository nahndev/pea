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
    const pageLoads = [`${FRONTEND_PAGE_COLUMN} IS NOT NULL`, ...(definition.where ? [definition.where] : [])].join(' AND ');
    const isOnTenant = `regexp_full_match(${TENANT}, '${DIMENSION_VALUE_PATTERN.source}', 'i')`;
    const rows = await queryRows(`
      WITH loads AS (SELECT *, ${TENANT} AS tenant FROM ${source} WHERE ${pageLoads}),
        pages AS (SELECT ${FRONTEND_PAGE_COLUMN}, ${definition.pageAggregate ?? 'NULL'} AS page_value FROM loads GROUP BY ${FRONTEND_PAGE_COLUMN})
      SELECT * FROM (
        SELECT tenant, ${FRONTEND_PAGE_COLUMN} AS page, count(*) AS loads, ${definition.aggregate} AS value
        FROM loads JOIN pages USING (${FRONTEND_PAGE_COLUMN})
        WHERE ${isOnTenant}
        GROUP BY tenant, ${FRONTEND_PAGE_COLUMN}, page_value
      )
      WHERE loads >= ${definition.minLoads} AND value IS NOT NULL
      ORDER BY value DESC, tenant ASC, page ASC
      LIMIT ${MAX_TENANT_PAGE_SUBJECTS}
    `);
    const where = `${pageLoads} AND ${isOnTenant}`;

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
