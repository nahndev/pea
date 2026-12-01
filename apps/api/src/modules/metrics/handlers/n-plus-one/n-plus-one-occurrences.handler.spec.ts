import { AnalysisSchema, MetricType, SubjectType } from '@tomato/constants';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Metric } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { type NPlusOneFixture, nPlusOneLine } from '../../../files/n-plus-one-log.fixtures';
import { createSubject } from '../../../subjects/subject';
import { NPlusOneOccurrencesHandler } from './n-plus-one-occurrences.handler';

describe('NPlusOneOccurrencesHandler', () => {
  let dir: string;
  let nPlusOneOccurrencesHandler: NPlusOneOccurrencesHandler;

  const metric = (type: string) => ({ id: 'm-1', type, description: '', config: {} }) as Metric;
  const context = (schema: AnalysisContext['schema'] = AnalysisSchema.N_PLUS_ONE): AnalysisContext => ({
    schema,
    logPath: join(dir, 'n_plus_one_log.log'),
  });

  const LINES: NPlusOneFixture[] = [
    { sql: 'SELECT 1', route: '/api/a' },
    { sql: 'SELECT 1', route: '/api/b' },
    { sql: 'SELECT 2', route: '/api/a' },
    { sql: 'SELECT 1', route: null },
  ];

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'n-plus-one-occurrences-'));
    nPlusOneOccurrencesHandler = new NPlusOneOccurrencesHandler();
    await writeFile(join(dir, 'n_plus_one_log.log'), LINES.map(nPlusOneLine).join('\n'));
  });

  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('counts N+1 detections per statement', async () => {
    await expect(nPlusOneOccurrencesHandler.handle(metric(MetricType.QUERY_N_PLUS_ONE_COUNT), context())).resolves.toEqual([
      { subject: createSubject(SubjectType.QUERY, 'SELECT 1'), value: 3 },
      { subject: createSubject(SubjectType.QUERY, 'SELECT 2'), value: 1 },
    ]);
  });

  it('counts N+1 detections per endpoint, without lines missing one', async () => {
    await expect(nPlusOneOccurrencesHandler.handle(metric(MetricType.ENDPOINT_N_PLUS_ONE_COUNT), context())).resolves.toEqual([
      { subject: createSubject(SubjectType.API, 'POST /api/a'), value: 2 },
      { subject: createSubject(SubjectType.API, 'POST /api/b'), value: 1 },
    ]);
  });

  it('ignores other schemas and metric types', async () => {
    await expect(nPlusOneOccurrencesHandler.handle(metric(MetricType.QUERY_N_PLUS_ONE_COUNT), context(AnalysisSchema.BUG))).resolves.toEqual([]);
    await expect(nPlusOneOccurrencesHandler.handle(metric(MetricType.ERROR_OCCURRENCES), context())).resolves.toEqual([]);
  });
});
