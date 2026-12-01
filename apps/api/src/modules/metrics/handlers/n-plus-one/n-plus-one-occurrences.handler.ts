import { Injectable } from '@nestjs/common';
import { AnalysisSchema } from '@tomato/constants';
import type { Metric } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { queryRows } from '../../../files/duckdb-query';
import { dimensionValues } from '../../../files/log-dimensions';
import { nPlusOneQueries } from '../../../files/n-plus-one-queries';
import { createSubject } from '../../../subjects/subject';
import { MAX_N_PLUS_ONE_SUBJECTS, N_PLUS_ONE_SUBJECT_BY_METRIC_TYPE } from '../../metrics.constants';
import type { MetricHandler, MetricMeasurement } from '../metric-handler.types';

@Injectable()
export class NPlusOneOccurrencesHandler implements MetricHandler {
  async handle(metric: Metric, context: AnalysisContext): Promise<MetricMeasurement[]> {
    if (context.schema !== AnalysisSchema.N_PLUS_ONE) return [];
    const subject = N_PLUS_ONE_SUBJECT_BY_METRIC_TYPE.get(metric.type);
    if (!subject) return [];

    const source = nPlusOneQueries(context.logPath);
    const rows = await queryRows(`
      SELECT ${subject.column} AS subject, count(*) AS value
      FROM ${source}
      WHERE ${subject.column} IS NOT NULL
      GROUP BY ${subject.column}
      ORDER BY value DESC, subject ASC
      LIMIT ${MAX_N_PLUS_ONE_SUBJECTS}
    `);

    const dimensions = await dimensionValues({ source, groupBy: subject.column });
    return rows.map((row) => ({
      subject: createSubject(subject.type, String(row.subject)),
      value: Number(row.value),
      dimensions: dimensions.get(String(row.subject)),
    }));
  }
}
