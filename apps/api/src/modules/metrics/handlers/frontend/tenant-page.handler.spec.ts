import { AnalysisSchema, MetricType, MIN_BREAKDOWN_LINES, SubjectType } from '@tomato/constants';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Metric } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { type PageLoadFixture, pageLoadLine, pageOf } from '../../../files/frontend-metric.fixtures';
import { createDimensionSubject, createSubject } from '../../../subjects/subject';
import { TenantPageHandler } from './tenant-page.handler';

describe('TenantPageHandler', () => {
  const acme = '11111111-1111-4111-8111-111111111111';
  const globex = '22222222-2222-4222-8222-222222222222';
  let dir: string;
  let tenantPageHandler: TenantPageHandler;

  const metric = (type: string) => ({ id: 'm-1', type, description: '', config: {} }) as Metric;
  const context = (schema: AnalysisContext['schema'] = AnalysisSchema.FRONTEND): AnalysisContext => ({ schema, logPath: join(dir, 'frontend_metric.log') });
  const writeLog = (loads: PageLoadFixture[]) => writeFile(join(dir, 'frontend_metric.log'), loads.map(pageLoadLine).join('\n'));
  const times = (count: number, load: PageLoadFixture): PageLoadFixture[] => Array.from({ length: count }, () => load);

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'tenant-page-'));
    tenantPageHandler = new TenantPageHandler();
  });

  afterEach(() => rm(dir, { recursive: true, force: true }));

  const loads = [
    ...times(MIN_BREAKDOWN_LINES, { durationMs: 1000, route: '/agenda', dimensions: { tid: acme } }),
    ...times(MIN_BREAKDOWN_LINES, { durationMs: 5000, route: '/agenda', dimensions: { tid: globex } }),
    ...times(MIN_BREAKDOWN_LINES - 1, { durationMs: 9000, route: '/groupe', dimensions: { tid: acme } }),
    ...times(MIN_BREAKDOWN_LINES, { durationMs: 9000, route: '/agenda', dimensions: { tid: 'someone@example.com' } }),
    ...times(MIN_BREAKDOWN_LINES, { durationMs: 9000, route: '/agenda' }),
  ];

  it('measures each page on each tenant with enough loads, highest first, as a composite of both', async () => {
    await writeLog(loads);

    const measurements = await tenantPageHandler.handle(metric(MetricType.TENANT_PAGE_RELOAD_P95), context());

    expect(measurements.map(({ subject, value }) => [subject?.name, value])).toEqual([
      [`/agenda · ${globex}`, 5000],
      [`/agenda · ${acme}`, 1000],
    ]);
    expect(measurements[1].subject).toMatchObject({
      type: SubjectType.COMPOSITE,
      parts: [createSubject(SubjectType.PAGE, pageOf('/agenda')), createDimensionSubject({ type: 'tid', value: acme })],
    });
    expect(measurements[1].dimensions).toEqual([{ type: 'tid', value: acme, count: MIN_BREAKDOWN_LINES }]);
  });

  it('counts the loads of a page on a tenant without a minimum', async () => {
    await writeLog(loads);

    const measurements = await tenantPageHandler.handle(metric(MetricType.TENANT_PAGE_LOAD_COUNT), context());

    expect(measurements.map(({ subject, value }) => [subject?.name, value])).toEqual([
      [`/agenda · ${acme}`, MIN_BREAKDOWN_LINES],
      [`/agenda · ${globex}`, MIN_BREAKDOWN_LINES],
      [`/groupe · ${acme}`, MIN_BREAKDOWN_LINES - 1],
    ]);
  });

  it('measures loads from another route only', async () => {
    await writeLog(times(MIN_BREAKDOWN_LINES, { durationMs: 2000, route: '/agenda', previousRoute: '/groupe', dimensions: { tid: acme } }));

    await expect(tenantPageHandler.handle(metric(MetricType.TENANT_PAGE_RELOAD_P95), context())).resolves.toEqual([]);
    const [fromRoute] = await tenantPageHandler.handle(metric(MetricType.TENANT_PAGE_FROM_ROUTE_P95), context());
    expect(fromRoute.value).toBe(2000);
  });

  it('measures nothing for another schema or metric', async () => {
    await writeLog(loads);

    await expect(tenantPageHandler.handle(metric(MetricType.TENANT_PAGE_LOAD_COUNT), context(AnalysisSchema.API))).resolves.toEqual([]);
    await expect(tenantPageHandler.handle(metric(MetricType.P95), context())).resolves.toEqual([]);
  });

  it('measures a page on a tenant against the same page on every tenant', async () => {
    await writeLog([
      ...times(MIN_BREAKDOWN_LINES, { durationMs: 2000, route: '/agenda', dimensions: { tid: acme } }),
      ...times(MIN_BREAKDOWN_LINES * 3, { durationMs: 1000, route: '/agenda', dimensions: { tid: globex } }),
    ]);

    const measurements = await tenantPageHandler.handle(metric(MetricType.TENANT_PAGE_P95_RATIO), context());

    expect(measurements.map(({ subject, value }) => [subject?.name, value])).toEqual([
      [`/agenda · ${acme}`, 100],
      [`/agenda · ${globex}`, 50],
    ]);
  });

  it('measures the median, the share of slow loads and the accounts of a page on a tenant', async () => {
    await writeLog([
      ...times(MIN_BREAKDOWN_LINES - 2, { durationMs: 1000, route: '/agenda', dimensions: { tid: acme, aid: 1 } }),
      { durationMs: 6000, route: '/agenda', dimensions: { tid: acme, aid: 2 } },
      { durationMs: 7000, route: '/agenda', dimensions: { tid: acme, aid: 'someone@example.com' } },
      { durationMs: 9000, route: '/agenda', status: 'aborted', dimensions: { tid: acme, aid: 3 } },
    ]);

    const [median] = await tenantPageHandler.handle(metric(MetricType.TENANT_PAGE_P50), context());
    const [slow] = await tenantPageHandler.handle(metric(MetricType.TENANT_PAGE_SLOW_RATE), context());
    const [accounts] = await tenantPageHandler.handle(metric(MetricType.TENANT_PAGE_ACCOUNT_COUNT), context());

    expect(median.value).toBe(1000);
    expect(slow.value).toBeCloseTo(10);
    expect(accounts.value).toBe(3);
  });

  it('measures the P50, P90 and P95 load duration of a page on a tenant', async () => {
    await writeLog([
      ...Array.from({ length: MIN_BREAKDOWN_LINES }, (_, index): PageLoadFixture => ({ durationMs: (index + 1) * 100, route: '/agenda', dimensions: { tid: acme } })),
      { durationMs: 99000, route: '/agenda', status: 'aborted', dimensions: { tid: acme } },
    ]);

    const values = await Promise.all(
      [MetricType.TENANT_PAGE_P50, MetricType.TENANT_PAGE_P90, MetricType.TENANT_PAGE_P95].map(async (type) => (await tenantPageHandler.handle(metric(type), context()))[0].value),
    );
    expect(values.map((value) => Math.round(value))).toEqual([1050, 1810, 1905]);
  });
});
