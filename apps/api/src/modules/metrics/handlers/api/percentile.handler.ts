import { DuckDBInstance } from '@duckdb/node-api';
import { Injectable } from '@nestjs/common';
import type { Metric } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { wholeFileDimensions } from '../../../files/log-dimensions';
import { type LogDurations, logDurations } from '../../../files/log-durations';
import { PERCENTILE_BY_METRIC_TYPE } from '../../metrics.constants';
import type { MetricHandler, MetricMeasurement } from '../metric-handler.types';

@Injectable()
export class PercentileHandler implements MetricHandler {
  async handle(metric: Metric, context: AnalysisContext): Promise<MetricMeasurement[]> {
    const percentile = PERCENTILE_BY_METRIC_TYPE.get(metric.type);
    if (percentile === undefined) return [];

    const durations = logDurations(context.schema, context.logPath);
    const value = await this.percentile(durations, percentile);
    if (value === null) return [];
    return [{ value, dimensions: await wholeFileDimensions({ source: durations.source, measure: `quantile_cont(${durations.column}, ${percentile})` }) }];
  }

  private async percentile({ source, column }: LogDurations, percentile: number): Promise<number | null> {
    const instance = await DuckDBInstance.create(':memory:');
    const connection = await instance.connect();
    try {
      const reader = await connection.runAndReadAll(
        `SELECT quantile_cont(${column}, ${percentile}) AS value FROM ${source}`,
      );
      const [row] = reader.getRowObjects();
      return row?.value === null || row?.value === undefined ? null : Number(row.value);
    } finally {
      connection.closeSync();
      instance.closeSync();
    }
  }
}
