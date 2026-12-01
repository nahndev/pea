import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { queryRows } from './duckdb-query';
import { nPlusOneQueries } from './n-plus-one-queries';

describe('nPlusOneQueries', () => {
  let dir: string;
  const read = async (lines: string[]) => {
    const path = join(dir, 'n_plus_one_log.log');
    await writeFile(path, lines.join('\n'));
    return queryRows(`SELECT statement, endpoint, repeats FROM ${nPlusOneQueries(path)} ORDER BY repeats`);
  };

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'n-plus-one-'));
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('reads one repeated statement per line', async () => {
    await expect(
      read([
        JSON.stringify({
          '@timestamp': '2026-11-27T02:43:49.140Z',
          'http.request.method': 'post',
          'url.path': '/api/v2/workflow/create',
          'db.query.text': '  SELECT t0.id\n  FROM ui_control t0\tWHERE t0.code = ? ',
          'db.query.count': 8,
          'trace.id': '4bf92f3577b34da6',
        }),
        '{"db.query.text":"SELECT 1","db.query.count":12}',
        '{"http.request.method":"GET","db.query.text":"SELECT 2","db.query.count":5}',
      ]),
    ).resolves.toEqual([
      { statement: 'SELECT 2', endpoint: null, repeats: 5 },
      { statement: 'SELECT t0.id FROM ui_control t0 WHERE t0.code = ?', endpoint: 'POST /api/v2/workflow/create', repeats: 8 },
      { statement: 'SELECT 1', endpoint: null, repeats: 12 },
    ]);
  });

  it('ignores lines without statement or count', async () => {
    await expect(
      read([
        '{"db.query.count":8}',
        '{"db.query.text":"  ","db.query.count":8}',
        '{"db.query.text":"SELECT 1"}',
        '{"db.query.text":"SELECT 1","db.query.count":0}',
        '{"db.query.text":"SELECT 3","db.query.count":3}',
      ]),
    ).resolves.toEqual([{ statement: 'SELECT 3', endpoint: null, repeats: 3 }]);
  });
});
