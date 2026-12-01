import { AnalysisSchema, MetricType } from '@tomato/constants';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Metric } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { type NPlusOneFixture, nPlusOneLine } from '../../../files/n-plus-one-log.fixtures';
import { NPlusOneStatHandler } from './n-plus-one-stat.handler';

describe('NPlusOneStatHandler', () => {
  let dir: string;
  let nPlusOneStatHandler: NPlusOneStatHandler;

  const metric = (type: string) => ({ id: 'm-1', type, description: '', config: {} }) as Metric;
  const context = (schema: AnalysisContext['schema'] = AnalysisSchema.N_PLUS_ONE): AnalysisContext => ({
    schema,
    logPath: join(dir, 'n_plus_one_log.log'),
  });

  const writeLog = (lines: NPlusOneFixture[]) => writeFile(join(dir, 'n_plus_one_log.log'), lines.map(nPlusOneLine).join('\n'));

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'n-plus-one-stat-'));
    nPlusOneStatHandler = new NPlusOneStatHandler();
  });

  afterEach(() => rm(dir, { recursive: true, force: true }));

  const LINES: NPlusOneFixture[] = [
    { sql: 'SELECT 1', count: 5, route: '/api/a' },
    { sql: 'SELECT 1', count: 60, route: '/api/b' },
    { sql: 'SELECT 2', count: 10, route: '/api/a' },
    { sql: 'SELECT 2', count: 5, route: null },
  ];

  it.each([
    [MetricType.N_PLUS_ONE_COUNT, 4],
    [MetricType.N_PLUS_ONE_QUERY_COUNT, 2],
    [MetricType.N_PLUS_ONE_ENDPOINT_COUNT, 2],
    [MetricType.REPEATED_QUERY_COUNT, 80],
    [MetricType.MAX_QUERY_REPEATS, 60],
  ])('measures %s', async (type, expected) => {
    await writeLog(LINES);

    await expect(nPlusOneStatHandler.handle(metric(type), context())).resolves.toEqual([{ value: expected, dimensions: [] }]);
  });

  it('measures the P95 of runs per detection', async () => {
    await writeLog(LINES);

    const [measurement] = await nPlusOneStatHandler.handle(metric(MetricType.QUERY_REPEATS_P95), context());
    expect(measurement?.value).toBeCloseTo(52.5);
  });

  it('counts zero on an empty log and skips values it cannot measure', async () => {
    await writeLog([]);

    await expect(nPlusOneStatHandler.handle(metric(MetricType.N_PLUS_ONE_COUNT), context())).resolves.toEqual([{ value: 0, dimensions: [] }]);
    await expect(nPlusOneStatHandler.handle(metric(MetricType.REPEATED_QUERY_COUNT), context())).resolves.toEqual([{ value: 0, dimensions: [] }]);
    await expect(nPlusOneStatHandler.handle(metric(MetricType.MAX_QUERY_REPEATS), context())).resolves.toEqual([]);
  });

  it('ignores other schemas and metric types', async () => {
    await writeLog([{}]);

    await expect(nPlusOneStatHandler.handle(metric(MetricType.N_PLUS_ONE_COUNT), context(AnalysisSchema.API))).resolves.toEqual([]);
    await expect(nPlusOneStatHandler.handle(metric(MetricType.P95), context())).resolves.toEqual([]);
  });
});
