import { Injectable } from '@nestjs/common';
import { AnalysisSchema, SubjectType } from '@tomato/constants';
import type { Rule } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { queryRows } from '../../../files/duckdb-query';
import { dimensionValues } from '../../../files/log-dimensions';
import {
  N_PLUS_ONE_ENDPOINT_COLUMN,
  N_PLUS_ONE_REPEATS_COLUMN,
  N_PLUS_ONE_STATEMENT_COLUMN,
  nPlusOneQueries,
} from '../../../files/n-plus-one-queries';
import { createSubject } from '../../../subjects/subject';
import { MAX_N_PLUS_ONE_ISSUES, REPEATED_QUERY_RULE_BY_TYPE } from '../../rules.constants';
import type { RuleConfig } from '../../rules.types';
import type { RuleHandler, RuleIssue } from '../rule-handler.types';

@Injectable()
export class RepeatedQueryHandler implements RuleHandler {
  async handle(rule: Rule, context: AnalysisContext): Promise<RuleIssue[]> {
    if (context.schema !== AnalysisSchema.N_PLUS_ONE) return [];
    const definition = REPEATED_QUERY_RULE_BY_TYPE.get(rule.type);
    const limit = definition ? (rule.config as RuleConfig)[definition.limit] : undefined;
    if (!definition || typeof limit !== 'number') return [];

    const source = nPlusOneQueries(context.logPath);
    const rows = await queryRows(`
      SELECT * FROM (
        SELECT
          ${N_PLUS_ONE_STATEMENT_COLUMN} AS statement,
          count(*)::INTEGER AS detections,
          max(${N_PLUS_ONE_REPEATS_COLUMN}) AS max_repeats,
          count(DISTINCT ${N_PLUS_ONE_ENDPOINT_COLUMN})::INTEGER AS endpoints,
          arg_max(${N_PLUS_ONE_ENDPOINT_COLUMN}, ${N_PLUS_ONE_REPEATS_COLUMN}) AS worst_endpoint
        FROM ${source}
        GROUP BY ${N_PLUS_ONE_STATEMENT_COLUMN}
      )
      WHERE ${definition.value} ${definition.isStrict ? '>' : '>='} ${limit}
      ORDER BY ${definition.value} DESC, statement ASC
      LIMIT ${MAX_N_PLUS_ONE_ISSUES}
    `);

    const dimensions = await dimensionValues({ source, groupBy: N_PLUS_ONE_STATEMENT_COLUMN });
    return rows.map((row) => ({
      ruleId: rule.id,
      description: definition.describe(
        {
          detections: Number(row.detections),
          maxRepeats: Number(row.max_repeats),
          endpoints: Number(row.endpoints),
          worstEndpoint: typeof row.worst_endpoint === 'string' ? row.worst_endpoint : null,
        },
        limit,
      ),
      subject: createSubject(SubjectType.QUERY, String(row.statement)),
      dimensions: dimensions.get(String(row.statement)),
    }));
  }
}
