import { MetricType } from '@tomato/constants';
import { describe, expect, it } from 'vitest';
import type { SubjectView } from '@tomato/types';
import { metricBreakdownLabel, metricSeriesKey, metricSeriesLabel } from './metric-series';

const cart: SubjectView = { uuid: 'su-1', type: 'API', description: 'GET /api/cart', name: 'GET /api/cart', qualifier: '' };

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

  it('titles a breakdown value after its result', () => {
    expect(metricBreakdownLabel(MetricType.P95, null, { type: 'tid', value: '12121212121', count: 30, measure: 4210 })).toBe('P95 duration · [dimension:tid:12121212121]');
  });

  it('titles a page on a tenant with the page and the tenant', () => {
    const page: SubjectView = { uuid: '11111111-1111-5111-8111-111111111111', type: 'PAGE', description: '[page-load][route] /agenda', name: '/agenda', qualifier: '[page-load][route]' };
    const tenant: SubjectView = { uuid: '22222222-2222-5222-8222-222222222222', type: 'DIMENSION', description: '[dimension:tid:42]', name: '42', qualifier: 'tid' };
    const pageOnTenant: SubjectView = {
      uuid: '33333333-3333-5333-8333-333333333333',
      type: 'COMPOSITE',
      description: `[subject:${page.uuid}] · [subject:${tenant.uuid}]`,
      name: '/agenda · 42',
      qualifier: '[page-load][route] · tid',
      parts: [page, tenant],
    };
    expect(metricSeriesLabel(MetricType.TENANT_PAGE_RELOAD_P95, pageOnTenant)).toBe('P95 load duration per page and tenant on reload · [page-load][route] /agenda · [dimension:tid:42]');
  });

  it('shows only the metric name for a whole-file result', () => {
    expect(metricSeriesLabel(MetricType.P50, null)).toBe('P50 duration');
  });
});
