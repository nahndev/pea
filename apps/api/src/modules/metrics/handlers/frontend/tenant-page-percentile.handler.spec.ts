import { AnalysisSchema, MetricType, SubjectType } from '@tomato/constants';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Metric } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { type PageLoadFixture, pageLoadLine, pageOf } from '../../../files/frontend-metric.fixtures';
import { createContextSubject, createSubject } from '../../../subjects/subject';
import { MIN_TENANT_PAGE_LOADS } from '../../metrics.constants';
import { TenantPagePercentileHandler } from './tenant-page-percentile.handler';

describe('TenantPagePercentileHandler', () => {
  let dir: string;
  let tenantPagePercentileHandler: TenantPagePercentileHandler;

  const metric = (type: string = MetricType.TENANT_PAGE_RELOAD_P95) => ({ id: 'm-1', type, description: '', config: {} }) as Metric;
  const context = (schema: AnalysisContext['schema'] = AnalysisSchema.FRONTEND): AnalysisContext => ({ schema, logPath: join(dir, 'frontend_metric.log') });
  const writeLog = (loads: PageLoadFixture[]) => writeFile(join(dir, 'frontend_metric.log'), loads.map(pageLoadLine).join('\n'));
  const times = (count: number, load: PageLoadFixture): PageLoadFixture[] => Array.from({ length: count }, () => load);

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'tenant-page-percentile-'));
    tenantPagePercentileHandler = new TenantPagePercentileHandler();
  });

  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('measures each tenant and page with enough loads, as a composite of both, slowest first', async () => {
    await writeLog([
      ...times(MIN_TENANT_PAGE_LOADS, { durationMs: 1000, tid: 'acme', route: '/agenda' }),
      ...times(MIN_TENANT_PAGE_LOADS, { durationMs: 5000, tid: 'globex', route: '/agenda' }),
      ...times(MIN_TENANT_PAGE_LOADS - 1, { durationMs: 9000, tid: 'acme', route: '/groupe' }),
      ...times(MIN_TENANT_PAGE_LOADS, { durationMs: 9000, tid: 'acme', route: '/agenda', previousRoute: '/groupe' }),
      ...times(MIN_TENANT_PAGE_LOADS, { durationMs: 9000, route: '/agenda' }),
    ]);

    const measurements = await tenantPagePercentileHandler.handle(metric(), context());

    expect(measurements.map(({ subject, value }) => [subject?.name, value])).toEqual([
      ['globex · /agenda', 5000],
      ['acme · /agenda', 1000],
    ]);
    expect(measurements[1].subject).toMatchObject({
      type: SubjectType.COMPOSITE,
      parts: [createContextSubject('tid', 'acme'), createSubject(SubjectType.PAGE, pageOf('/agenda'))],
    });
  });

  it('measures loads from another route', async () => {
    await writeLog(times(MIN_TENANT_PAGE_LOADS, { durationMs: 2000, tid: 'acme', route: '/agenda', previousRoute: '/groupe' }));

    const measurements = await tenantPagePercentileHandler.handle(metric(MetricType.TENANT_PAGE_FROM_ROUTE_P95), context());
    expect(measurements.map(({ value }) => value)).toEqual([2000]);
  });

  it('measures nothing for another schema', async () => {
    await expect(tenantPagePercentileHandler.handle(metric(), context(AnalysisSchema.API))).resolves.toEqual([]);
  });
});
