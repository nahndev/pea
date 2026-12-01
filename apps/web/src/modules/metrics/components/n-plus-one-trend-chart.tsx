'use client';

import { AnalysisSchema } from '@tomato/constants';
import { MetricTrendChart, type TrendChartProps } from './metric-trend-chart';

export const NPlusOneTrendChart = (props: TrendChartProps) => (
  <MetricTrendChart schema={AnalysisSchema.N_PLUS_ONE} title="N+1 query trend" {...props} />
);
