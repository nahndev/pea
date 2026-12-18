import { AnalysisSchema, RuleType, SubjectType } from '@tomato/constants';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Rule } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { type ApiRequestFixture, apiRequestLine } from '../../../files/api-metric.fixtures';
import { createSubject } from '../../../subjects/subject';
import { LargeResponseHandler } from './large-response.handler';

const KB = 1024;

describe('LargeResponseHandler', () => {
  let dir: string;
  let largeResponseHandler: LargeResponseHandler;

  const rule = (config: object = { maxKb: 500 }) => ({ id: 'r-1', type: RuleType.LARGE_RESPONSE, config }) as Rule;
  const context = (): AnalysisContext => ({ schema: AnalysisSchema.API, logPath: join(dir, 'api_metric.log') });

  const writeLog = (requests: ApiRequestFixture[]) => writeFile(join(dir, 'api_metric.log'), requests.map(apiRequestLine).join('\n'));

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'large-response-'));
    largeResponseHandler = new LargeResponseHandler();
  });

  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('returns one issue per endpoint with a response over the limit, largest first', async () => {
    await writeLog([
      { durationMs: 10, route: '/api/cart', responseBytes: 600 * KB },
      { durationMs: 10, route: '/api/cart', responseBytes: 2 * KB },
      { durationMs: 10, route: '/api/export', responseBytes: 2048 * KB },
      { durationMs: 10, route: '/api/export', responseBytes: 800 * KB },
      { durationMs: 10, route: '/api/orders', responseBytes: 500 * KB },
      { durationMs: 10, route: '/api/unknown' },
    ]);

    await expect(largeResponseHandler.handle(rule(), context())).resolves.toEqual([
      {
        ruleId: 'r-1',
        description: 'Expected at most 500 KB, current max is 2048.0 KB (2 responses above)',
        subject: createSubject(SubjectType.API, 'GET /api/export'),
      },
      {
        ruleId: 'r-1',
        description: 'Expected at most 500 KB, current max is 600.0 KB (1 response above)',
        subject: createSubject(SubjectType.API, 'GET /api/cart'),
      },
    ]);
  });

  it('returns no issue for a log without response sizes', async () => {
    await writeLog([{ durationMs: 5000 }]);
    await expect(largeResponseHandler.handle(rule(), context())).resolves.toEqual([]);
  });

  it('returns no issue when the rule has no limit', async () => {
    await writeLog([{ durationMs: 10, responseBytes: 900 * KB }]);
    await expect(largeResponseHandler.handle(rule({}), context())).resolves.toEqual([]);
  });
});
