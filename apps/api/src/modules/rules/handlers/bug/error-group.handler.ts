import { Injectable } from '@nestjs/common';
import { AnalysisSchema } from '@tomato/constants';
import type { Rule } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import {
  BUG_LOG_GROUP_COLUMN,
  BUG_LOG_LOCATION_COLUMN,
  BUG_LOG_MESSAGE_COLUMN,
  BUG_LOG_TS_COLUMN,
  BUG_LOG_TYPE_COLUMN,
  bugLogEvents,
} from '../../../files/bug-log-events';
import { queryRows } from '../../../files/duckdb-query';
import { dimensionValues } from '../../../files/log-dimensions';
import { createErrorSubject } from '../../../subjects/subject';
import { ERROR_GROUP_RULE_BY_TYPE, MAX_BUG_ISSUES, MAX_ISSUE_MESSAGE_LENGTH } from '../../rules.constants';
import type { RuleConfig } from '../../rules.types';
import type { RuleHandler, RuleIssue } from '../rule-handler.types';

@Injectable()
export class ErrorGroupHandler implements RuleHandler {
  async handle(rule: Rule, context: AnalysisContext): Promise<RuleIssue[]> {
    if (context.schema !== AnalysisSchema.BUG) return [];
    const definition = ERROR_GROUP_RULE_BY_TYPE.get(rule.type);
    const { minCount } = rule.config as RuleConfig;
    if (!definition || typeof minCount !== 'number') return [];

    const source = bugLogEvents(context.logPath);
    const rows = await queryRows(`
      SELECT * FROM (
        SELECT
          ${BUG_LOG_GROUP_COLUMN} AS error_group,
          any_value(${BUG_LOG_TYPE_COLUMN}) AS error_type,
          any_value(${BUG_LOG_LOCATION_COLUMN}) AS error_location,
          count(*) FILTER (WHERE ${definition.condition}) AS total,
          arg_max(${BUG_LOG_MESSAGE_COLUMN}, coalesce(${BUG_LOG_TS_COLUMN}, 0)) FILTER (WHERE ${definition.condition} AND ${BUG_LOG_MESSAGE_COLUMN} IS NOT NULL) AS message
        FROM ${source}
        GROUP BY ${BUG_LOG_GROUP_COLUMN}
      )
      WHERE total >= ${minCount}
      ORDER BY total DESC, error_group ASC
      LIMIT ${MAX_BUG_ISSUES}
    `);

    const dimensions = await dimensionValues({ source, groupBy: BUG_LOG_GROUP_COLUMN, where: definition.condition });
    return rows.map((row) => {
      const message = typeof row.message === 'string' ? `: ${row.message.slice(0, MAX_ISSUE_MESSAGE_LENGTH)}` : '';
      return {
        ruleId: rule.id,
        description: `${definition.describe(Number(row.total))}${message}`,
        subject: createErrorSubject(String(row.error_group), row.error_type, row.error_location),
        dimensions: dimensions.get(String(row.error_group)),
      };
    });
  }
}
