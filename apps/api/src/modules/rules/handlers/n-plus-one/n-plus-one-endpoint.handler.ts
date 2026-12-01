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
import { MAX_N_PLUS_ONE_ISSUES } from '../../rules.constants';
import type { RuleConfig } from '../../rules.types';
import type { RuleHandler, RuleIssue } from '../rule-handler.types';

@Injectable()
export class NPlusOneEndpointHandler implements RuleHandler {
  async handle(rule: Rule, context: AnalysisContext): Promise<RuleIssue[]> {
    if (context.schema !== AnalysisSchema.N_PLUS_ONE) return [];
    const { minCount } = rule.config as RuleConfig;
    if (typeof minCount !== 'number') return [];

    const source = nPlusOneQueries(context.logPath);
    const rows = await queryRows(`
      SELECT
        ${N_PLUS_ONE_ENDPOINT_COLUMN} AS endpoint,
        count(*) AS detections,
        count(DISTINCT ${N_PLUS_ONE_STATEMENT_COLUMN}) AS statements,
        max(${N_PLUS_ONE_REPEATS_COLUMN}) AS max_repeats
      FROM ${source}
      WHERE ${N_PLUS_ONE_ENDPOINT_COLUMN} IS NOT NULL
      GROUP BY ${N_PLUS_ONE_ENDPOINT_COLUMN}
      HAVING count(*) >= ${minCount}
      ORDER BY detections DESC, endpoint ASC
      LIMIT ${MAX_N_PLUS_ONE_ISSUES}
    `);

    const dimensions = await dimensionValues({ source, groupBy: N_PLUS_ONE_ENDPOINT_COLUMN });
    return rows.map((row) => ({
      ruleId: rule.id,
      description: `${Number(row.detections)} N+1 queries detected over ${Number(row.statements)} distinct statements, up to ${Number(row.max_repeats)} runs per request`,
      subject: createSubject(SubjectType.API, String(row.endpoint)),
      dimensions: dimensions.get(String(row.endpoint)),
    }));
  }
}
