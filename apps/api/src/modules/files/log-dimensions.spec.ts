import { MIN_BREAKDOWN_LINES } from '@tomato/constants';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type PageLoadFixture, pageLoadLine, pageOf } from './frontend-metric.fixtures';
import { FRONTEND_DURATION_COLUMN, FRONTEND_PAGE_COLUMN, frontendPageLoads } from './frontend-page-loads';
import { dimensionValues, wholeFileDimensions } from './log-dimensions';

describe('dimensionValues', () => {
  const acme = '11111111-1111-4111-8111-111111111111';
  const globex = '22222222-2222-4222-8222-222222222222';
  let dir: string;

  const source = () => frontendPageLoads(join(dir, 'frontend_metric.log'));
  const writeLog = (loads: PageLoadFixture[]) => writeFile(join(dir, 'frontend_metric.log'), loads.map(pageLoadLine).join('\n'));
  const times = (count: number, load: PageLoadFixture): PageLoadFixture[] => Array.from({ length: count }, () => load);

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'log-dimensions-'));
  });

  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('counts the ids of each group, most frequent first, and drops what is not an id', async () => {
    await writeLog([
      ...times(3, { durationMs: 1000, route: '/agenda', dimensions: { tid: acme, aid: 7 } }),
      { durationMs: 1000, route: '/agenda', dimensions: { tid: globex } },
      { durationMs: 1000, route: '/agenda', dimensions: { tid: 'someone@example.com', sessionId: acme } },
      { durationMs: 1000, route: '/groupe', dimensions: 'not an object' },
    ]);

    const byPage = await dimensionValues({ source: source(), groupBy: FRONTEND_PAGE_COLUMN });

    expect(byPage.get(pageOf('/agenda'))).toEqual([
      { type: 'aid', value: '7', count: 3 },
      { type: 'tid', value: acme, count: 3 },
      { type: 'tid', value: globex, count: 1 },
    ]);
    expect(byPage.has(pageOf('/groupe'))).toBe(false);
  });

  it('measures a value again only with enough lines', async () => {
    await writeLog([
      ...times(MIN_BREAKDOWN_LINES, { durationMs: 4000, dimensions: { tid: acme } }),
      ...times(MIN_BREAKDOWN_LINES - 1, { durationMs: 9000, dimensions: { tid: globex } }),
    ]);

    await expect(wholeFileDimensions({ source: source(), measure: `quantile_cont(${FRONTEND_DURATION_COLUMN}, 0.95)` })).resolves.toEqual([
      { type: 'tid', value: acme, count: MIN_BREAKDOWN_LINES, measure: 4000 },
      { type: 'tid', value: globex, count: MIN_BREAKDOWN_LINES - 1 },
    ]);
  });
});
