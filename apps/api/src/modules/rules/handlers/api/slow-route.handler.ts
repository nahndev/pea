import { Injectable } from '@nestjs/common';
import { SubjectType } from '@tomato/constants';
import type { Rule } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import {
  API_METRIC_DURATION_COLUMN,
  API_METRIC_ENDPOINT_COLUMN,
  apiMetricRequests,
} from '../../../files/api-metric-requests';
import { queryRows } from '../../../files/duckdb-query';
import { dimensionValues } from '../../../files/log-dimensions';
import { createSubject } from '../../../subjects/subject';
import { DEFAULT_MIN_REQUESTS, ROUTE_PERCENTILE } from '../../rules.constants';
import type { RuleConfig } from '../../rules.types';
import type { RuleHandler, RuleIssue } from '../rule-handler.types';

@Injectable()
export class SlowRouteHandler implements RuleHandler {
  async handle(rule: Rule, context: AnalysisContext): Promise<RuleIssue[]> {
    const { thresholdMs, minRequests = DEFAULT_MIN_REQUESTS } = rule.config as RuleConfig;
    if (typeof thresholdMs !== 'number' || typeof minRequests !== 'number') return [];

    const source = apiMetricRequests(context.logPath);
    const rows = await queryRows(`
      SELECT * FROM (
        SELECT ${API_METRIC_ENDPOINT_COLUMN} AS endpoint, count(*) AS total, quantile_cont(${API_METRIC_DURATION_COLUMN}, ${ROUTE_PERCENTILE}) AS value
        FROM ${source}
        GROUP BY ${API_METRIC_ENDPOINT_COLUMN}
      )
      WHERE total >= ${minRequests} AND value > ${thresholdMs}
      ORDER BY value DESC
    `);

    const dimensions = await dimensionValues({ source, groupBy: API_METRIC_ENDPOINT_COLUMN });
    return rows.map((row) => ({
      ruleId: rule.id,
      description: `P95 ${Number(row.value).toFixed(1)}ms exceeds threshold ${thresholdMs}ms`,
      subject: createSubject(SubjectType.API, String(row.endpoint)),
      dimensions: dimensions.get(String(row.endpoint)),
    }));
  }
}
