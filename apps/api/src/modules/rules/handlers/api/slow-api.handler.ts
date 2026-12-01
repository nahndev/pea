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
import type { RuleConfig } from '../../rules.types';
import type { RuleHandler, RuleIssue } from '../rule-handler.types';

@Injectable()
export class SlowApiHandler implements RuleHandler {
  async handle(rule: Rule, context: AnalysisContext): Promise<RuleIssue[]> {
    const { thresholdMs } = rule.config as RuleConfig;
    if (typeof thresholdMs !== 'number') return [];

    const source = apiMetricRequests(context.logPath);
    const rows = await queryRows(`
      SELECT ${API_METRIC_ENDPOINT_COLUMN} AS endpoint,
        max(${API_METRIC_DURATION_COLUMN}) AS value
      FROM ${source}
      GROUP BY ${API_METRIC_ENDPOINT_COLUMN}
      HAVING max(${API_METRIC_DURATION_COLUMN}) > ${thresholdMs}
      ORDER BY value DESC
    `);

    const dimensions = await dimensionValues({ source, groupBy: API_METRIC_ENDPOINT_COLUMN, where: `${API_METRIC_DURATION_COLUMN} > ${thresholdMs}` });
    return rows.map((row) => ({
      ruleId: rule.id,
      description: `Expected less than ${thresholdMs}ms, current max is ${Number(row.value).toFixed(1)}ms`,
      subject: createSubject(SubjectType.API, String(row.endpoint)),
      dimensions: dimensions.get(String(row.endpoint)),
    }));
  }
}
