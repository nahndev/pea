import { AnalysisSchema, MetricType, SubjectType } from '@tomato/constants';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Metric } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { type PageLoadFixture, pageLoadLine } from '../../../files/frontend-metric.fixtures';
import { TenantPercentileHandler } from './tenant-percentile.handler';

describe('TenantPercentileHandler', () => {
  let dir: string;
  let tenantPercentileHandler: TenantPercentileHandler;

  const metric = (type: string = MetricType.TENANT_P95) => ({ id: 'm-1', type, description: '', config: {} }) as Metric;
  const context = (schema: AnalysisContext['schema'] = AnalysisSchema.FRONTEND): AnalysisContext => ({ schema, logPath: join(dir, 'frontend_metric.log') });
  const writeLog = (loads: PageLoadFixture[]) => writeFile(join(dir, 'frontend_metric.log'), loads.map(pageLoadLine).join('\n'));

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'tenant-percentile-'));
    tenantPercentileHandler = new TenantPercentileHandler();
  });

  afterEach(() => rm(dir, { recursive: true, force: true }));

  const loads: PageLoadFixture[] = [
    { durationMs: 1000, tid: 'tenant-a' },
    { durationMs: 3000, tid: 'tenant-a' },
    { durationMs: 9000, tid: 'tenant-b' },
    { durationMs: 90000, tid: 'tenant-b', status: 'aborted' },
    { durationMs: 500, tid: 'tenant-c', status: 'aborted' },
    { durationMs: 99000 },
  ];

  it('measures each tenant, slowest first, without aborted loads nor loads without tenant', async () => {
    await writeLog(loads);

    const measurements = await tenantPercentileHandler.handle(metric(MetricType.TENANT_P50), context());

    expect(measurements.map(({ subject, value }) => [subject?.description, value])).toEqual([
      ['[context:tid:tenant-b]', 9000],
      ['[context:tid:tenant-a]', 2000],
    ]);
    expect(measurements[0].subject).toMatchObject({ type: SubjectType.CONTEXT, name: 'tenant-b', context: 'tid' });
  });

  it('measures nothing for another schema or a file without tenant', async () => {
    await writeLog([{ durationMs: 1000 }]);

    await expect(tenantPercentileHandler.handle(metric(), context())).resolves.toEqual([]);
    await expect(tenantPercentileHandler.handle(metric(), context(AnalysisSchema.API))).resolves.toEqual([]);
  });
});
