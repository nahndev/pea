import { Injectable } from '@nestjs/common';
import { AnalysisSchema } from '@tomato/constants';
import type { Metric } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { queryRows } from '../../../files/duckdb-query';
import { wholeFileDimensions } from '../../../files/log-dimensions';
import { nPlusOneQueries } from '../../../files/n-plus-one-queries';
import { N_PLUS_ONE_AGGREGATE_BY_METRIC_TYPE } from '../../metrics.constants';
import type { MetricHandler, MetricMeasurement } from '../metric-handler.types';

@Injectable()
export class NPlusOneStatHandler implements MetricHandler {
  async handle(metric: Metric, context: AnalysisContext): Promise<MetricMeasurement[]> {
    if (context.schema !== AnalysisSchema.N_PLUS_ONE) return [];
    const aggregate = N_PLUS_ONE_AGGREGATE_BY_METRIC_TYPE.get(metric.type);
    if (aggregate === undefined) return [];

    const source = nPlusOneQueries(context.logPath);
    const [row] = await queryRows(`SELECT ${aggregate} AS value FROM ${source}`);
    if (row?.value === null || row?.value === undefined) return [];
    return [{ value: Number(row.value), dimensions: await wholeFileDimensions({ source, measure: aggregate }) }];
  }
}
