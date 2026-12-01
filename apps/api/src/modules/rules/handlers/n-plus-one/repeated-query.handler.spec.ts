import { AnalysisSchema, RuleType, SubjectType } from '@tomato/constants';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Rule } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { type NPlusOneFixture, nPlusOneLine } from '../../../files/n-plus-one-log.fixtures';
import { createSubject } from '../../../subjects/subject';
import { RepeatedQueryHandler } from './repeated-query.handler';

describe('RepeatedQueryHandler', () => {
  let dir: string;
  let repeatedQueryHandler: RepeatedQueryHandler;

  const rule = (type: string, config: object) => ({ id: 'r-1', type, config }) as Rule;
  const context = (schema: AnalysisContext['schema'] = AnalysisSchema.N_PLUS_ONE): AnalysisContext => ({
    schema,
    logPath: join(dir, 'n_plus_one_log.log'),
  });

  const MENU = 'SELECT t0.id FROM menu_item t0 WHERE t0.id = ?';
  const ETAPE = 'SELECT t0.id FROM etape t0 WHERE t0.process_modele_id = ?';
  const LINES: NPlusOneFixture[] = [
    { sql: MENU, count: 51, route: '/api/prestataire/create_prestataire' },
    { sql: MENU, count: 6, route: '/api/prestataire/create_prestataire' },
    { sql: MENU, count: 8, route: '/api/v3/process/create' },
    { sql: ETAPE, count: 6, route: '/api/v3/process/create' },
  ];

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'repeated-query-'));
    repeatedQueryHandler = new RepeatedQueryHandler();
    await writeFile(join(dir, 'n_plus_one_log.log'), LINES.map(nPlusOneLine).join('\n'));
  });

  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('creates one issue per statement repeated in at least the min count of requests', async () => {
    await expect(repeatedQueryHandler.handle(rule(RuleType.N_PLUS_ONE_QUERY, { minCount: 3 }), context())).resolves.toEqual([
      {
        ruleId: 'r-1',
        description: 'Repeated in 3 requests on 2 endpoints, up to 51 times per request',
        subject: createSubject(SubjectType.QUERY, MENU),
      },
    ]);
  });

  it('orders statements by requests', async () => {
    const issues = await repeatedQueryHandler.handle(rule(RuleType.N_PLUS_ONE_QUERY, { minCount: 1 }), context());

    expect(issues.map(({ description }) => description)).toEqual([
      'Repeated in 3 requests on 2 endpoints, up to 51 times per request',
      'Repeated in 1 requests on 1 endpoint, up to 6 times per request',
    ]);
  });

  it('creates one issue per statement run more than the max repeats in one request', async () => {
    await expect(repeatedQueryHandler.handle(rule(RuleType.HEAVY_N_PLUS_ONE, { maxRepeats: 50 }), context())).resolves.toEqual([
      {
        ruleId: 'r-1',
        description: 'Ran 51 times in one request of POST /api/prestataire/create_prestataire, above 50',
        subject: createSubject(SubjectType.QUERY, MENU),
      },
    ]);
    await expect(repeatedQueryHandler.handle(rule(RuleType.HEAVY_N_PLUS_ONE, { maxRepeats: 51 }), context())).resolves.toEqual([]);
  });

  it('ignores other schemas, other rule types and a config without limit', async () => {
    await expect(repeatedQueryHandler.handle(rule(RuleType.N_PLUS_ONE_QUERY, { minCount: 1 }), context(AnalysisSchema.API))).resolves.toEqual([]);
    await expect(repeatedQueryHandler.handle(rule(RuleType.SLOW_PAGE, { minCount: 1 }), context())).resolves.toEqual([]);
    await expect(repeatedQueryHandler.handle(rule(RuleType.HEAVY_N_PLUS_ONE, { minCount: 1 }), context())).resolves.toEqual([]);
  });
});
