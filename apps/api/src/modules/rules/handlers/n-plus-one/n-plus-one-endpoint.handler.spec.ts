import { AnalysisSchema, RuleType, SubjectType } from '@tomato/constants';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Rule } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { type NPlusOneFixture, nPlusOneLine } from '../../../files/n-plus-one-log.fixtures';
import { createSubject } from '../../../subjects/subject';
import { NPlusOneEndpointHandler } from './n-plus-one-endpoint.handler';

describe('NPlusOneEndpointHandler', () => {
  let dir: string;
  let nPlusOneEndpointHandler: NPlusOneEndpointHandler;

  const rule = (config: object) => ({ id: 'r-1', type: RuleType.N_PLUS_ONE_ENDPOINT, config }) as Rule;
  const context = (schema: AnalysisContext['schema'] = AnalysisSchema.N_PLUS_ONE): AnalysisContext => ({
    schema,
    logPath: join(dir, 'n_plus_one_log.log'),
  });

  const LINES: NPlusOneFixture[] = [
    { sql: 'SELECT 1', count: 51, route: '/api/prestataire/create_prestataire' },
    { sql: 'SELECT 2', count: 7, route: '/api/prestataire/create_prestataire' },
    { sql: 'SELECT 1', count: 6, route: '/api/prestataire/create_prestataire' },
    { sql: 'SELECT 1', count: 8, method: 'PUT', route: '/api/v3/process/sign' },
    { sql: 'SELECT 1', count: 9, route: null },
  ];

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'n-plus-one-endpoint-'));
    nPlusOneEndpointHandler = new NPlusOneEndpointHandler();
    await writeFile(join(dir, 'n_plus_one_log.log'), LINES.map(nPlusOneLine).join('\n'));
  });

  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('creates one issue per endpoint with at least the min count of N+1 queries', async () => {
    await expect(nPlusOneEndpointHandler.handle(rule({ minCount: 2 }), context())).resolves.toEqual([
      {
        ruleId: 'r-1',
        description: '3 N+1 queries detected over 2 distinct statements, up to 51 runs per request',
        subject: createSubject(SubjectType.API, 'POST /api/prestataire/create_prestataire'),
      },
    ]);
  });

  it('skips lines without endpoint', async () => {
    const issues = await nPlusOneEndpointHandler.handle(rule({ minCount: 1 }), context());

    expect(issues.map(({ subject }) => subject?.description)).toEqual(['POST /api/prestataire/create_prestataire', 'PUT /api/v3/process/sign']);
  });

  it('ignores other schemas and a config without min count', async () => {
    await expect(nPlusOneEndpointHandler.handle(rule({ minCount: 1 }), context(AnalysisSchema.BUG))).resolves.toEqual([]);
    await expect(nPlusOneEndpointHandler.handle(rule({}), context())).resolves.toEqual([]);
  });
});
