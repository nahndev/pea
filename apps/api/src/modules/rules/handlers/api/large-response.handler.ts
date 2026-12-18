import { Injectable } from '@nestjs/common';
import { SubjectType } from '@tomato/constants';
import type { Rule } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { API_METRIC_ENDPOINT_COLUMN, API_METRIC_RESPONSE_BYTES_COLUMN, apiMetricRequests } from '../../../files/api-metric-requests';
import { queryRows } from '../../../files/duckdb-query';
import { createSubject } from '../../../subjects/subject';
import { BYTES_PER_KB } from '../../rules.constants';
import type { RuleConfig } from '../../rules.types';
import type { RuleHandler, RuleIssue } from '../rule-handler.types';

@Injectable()
export class LargeResponseHandler implements RuleHandler {
  async handle(rule: Rule, context: AnalysisContext): Promise<RuleIssue[]> {
    const { maxKb } = rule.config as RuleConfig;
    if (typeof maxKb !== 'number') return [];

    const rows = await queryRows(`
      SELECT ${API_METRIC_ENDPOINT_COLUMN} AS endpoint,
        max(${API_METRIC_RESPONSE_BYTES_COLUMN}) AS max_bytes,
        count(*) FILTER (WHERE ${API_METRIC_RESPONSE_BYTES_COLUMN} > ${maxKb * BYTES_PER_KB}) AS large
      FROM ${apiMetricRequests(context.logPath)}
      GROUP BY ${API_METRIC_ENDPOINT_COLUMN}
      HAVING max(${API_METRIC_RESPONSE_BYTES_COLUMN}) > ${maxKb * BYTES_PER_KB}
      ORDER BY max_bytes DESC
    `);

    return rows.map((row) => {
      const large = Number(row.large);
      return {
        ruleId: rule.id,
        description: `Expected at most ${maxKb} KB, current max is ${(Number(row.max_bytes) / BYTES_PER_KB).toFixed(1)} KB (${large} response${large === 1 ? '' : 's'} above)`,
        subject: createSubject(SubjectType.API, String(row.endpoint)),
      };
    });
  }
}
