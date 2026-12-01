import { MetricType } from '@tomato/constants';
import { describe, expect, it } from 'vitest';
import type { SubjectView } from '@tomato/types';
import { metricSeriesKey, metricSeriesLabel } from './metric-series';

const cart: SubjectView = { uuid: 'su-1', type: 'API', description: 'GET /api/cart', name: 'GET /api/cart', context: '' };

describe('metricSeriesKey', () => {
  it('joins the metric id and the subject uuid', () => {
    expect(metricSeriesKey('m-1', null)).toBe('m-1:');
    expect(metricSeriesKey('m-1', cart)).toBe('m-1:su-1');
  });
});

describe('metricSeriesLabel', () => {
  it('shows the endpoint after the metric name', () => {
    expect(metricSeriesLabel(MetricType.ENDPOINT_P95, cart)).toBe('P95 duration per endpoint · GET /api/cart');
  });

  it('titles a tenant result as <percentile> of [context:tid:<id>]', () => {
    const tenant: SubjectView = { uuid: 'su-2', type: 'CONTEXT', description: '[context:tid:12121212121]', name: '12121212121', context: 'tid' };
    expect(metricSeriesLabel(MetricType.TENANT_P95, tenant)).toBe('P95 duration of [context:tid:12121212121]');
  });

  it('shows only the metric name for a whole-file result', () => {
    expect(metricSeriesLabel(MetricType.P50, null)).toBe('P50 duration');
  });
});
