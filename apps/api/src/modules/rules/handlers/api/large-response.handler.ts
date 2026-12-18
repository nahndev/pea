import { Injectable } from '@nestjs/common';
import { SubjectType } from '@tomato/constants';
import type { Rule } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { API_METRIC_ENDPOINT_COLUMN, API_METRIC_RESPONSE_BYTES_COLUMN, apiMetricRequests } from '../../../files/api-metric-requests';
import { queryRows } from '../../../files/duckdb-query';
import { createSubject } from '../../../subjects/subject';
import { BYTES_PER_KB, KB_PER_MB } from '../../rules.constants';
import type { RuleConfig } from '../../rules.types';
import type { RuleHandler, RuleIssue } from '../rule-handler.types';

const formatKb = (kb: number) => (kb >= KB_PER_MB ? `${(kb / KB_PER_MB).toFixed(1)} MB` : `${kb.toFixed(1)} KB`);

@Injectable()
export class LargeResponseHandler implements RuleHandler {
  async handle(rule: Rule, context: AnalysisContext): Promise<RuleIssue[]> {
    const { maxKb } = rule.config as RuleConfig;
    if (typeof maxKb !== 'number') return [];

    const rows = await queryRows(`
      SELECT ${API_METRIC_ENDPOINT_COLUMN} AS endpoint,
        max(${API_METRIC_RESPONSE_BYTES_COLUMN}) AS max_bytes
      FROM ${apiMetricRequests(context.logPath)}
      GROUP BY ${API_METRIC_ENDPOINT_COLUMN}
      HAVING max(${API_METRIC_RESPONSE_BYTES_COLUMN}) > ${maxKb * BYTES_PER_KB}
      ORDER BY max_bytes DESC
    `);

    return rows.map((row) => ({
      ruleId: rule.id,
      description: `Expected at most ${maxKb} KB, current max is ${formatKb(Number(row.max_bytes) / BYTES_PER_KB)}`,
      subject: createSubject(SubjectType.API, String(row.endpoint)),
    }));
  }
}
