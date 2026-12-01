import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { queryRows } from '../../../files/duckdb-query';
import { nPlusOneQueries } from '../../../files/n-plus-one-queries';
import { convertWith } from '../../add-ons.testing';
import { perLine } from '../../convert-lines';
import { convertQueryLine, normalizeSql } from './queries.converter';

const queryLine = (context: Record<string, unknown> = {}, datetime = '2026-11-27T02:43:49.140193+00:00') =>
  `[${datetime}] query.WARNING: Potential N+1 query detected ${JSON.stringify({
    method: 'POST',
    path: '/api/v2/workflow/create',
    count: 8,
    sql: 'SELECT t0.id AS id_1, t0.code AS code_3 FROM ui_control t0 WHERE t0.code = ? LIMIT 1',
    ...context,
  })} []`;

const convert = (lines: string[]) => convertWith(perLine(convertQueryLine), lines.join('\n'));

describe('convertQueryLine', () => {
  it('converts a Monolog line to an n_plus_one_log line', async () => {
    const { content, converted, skipped } = await convert([queryLine()]);

    expect({ converted, skipped }).toEqual({ converted: 1, skipped: 0 });
    expect(JSON.parse(content)).toEqual({
      '@timestamp': '2026-11-27T02:43:49.140Z',
      'http.request.method': 'POST',
      'url.path': '/api/v2/workflow/create',
      'db.query.text': 'SELECT t0.id AS id_1, t0.code AS code_3 FROM ui_control t0 WHERE t0.code = ? LIMIT ?',
      'db.query.count': 8,
    });
  });

  it('replaces ids in the path', async () => {
    const { content } = await convert([queryLine({ method: 'get', path: '/api/process/generate-pdf-wopi/89850/3/1/1649?timeZone=-60' })]);

    expect(JSON.parse(content)).toMatchObject({
      'http.request.method': 'GET',
      'url.path': '/api/process/generate-pdf-wopi/{id}/{id}/{id}/{id}',
    });
  });

  it('reads lines of the Monolog JsonFormatter', async () => {
    const { content } = await convert([
      JSON.stringify({ message: 'Potential N+1 query detected', context: { method: 'PUT', path: '/api/v3/process/sign', count: 51, sql: 'SELECT 1' }, datetime: '2026-11-27T15:15:36.300292+00:00' }),
    ]);

    expect(JSON.parse(content)).toEqual({
      '@timestamp': '2026-11-27T15:15:36.300Z',
      'http.request.method': 'PUT',
      'url.path': '/api/v3/process/sign',
      'db.query.text': 'SELECT ?',
      'db.query.count': 51,
    });
  });

  it('keeps a line without request', async () => {
    const { content } = await convert([queryLine({ method: undefined, path: undefined })]);

    expect(JSON.parse(content)).not.toHaveProperty('url.path');
  });

  it('skips lines without sql or a positive integer count, and unreadable lines', async () => {
    const { converted, skipped } = await convert([
      queryLine({ sql: ' ' }),
      queryLine({ count: 0 }),
      queryLine({ count: '8' }),
      queryLine({ count: 2.5 }),
      '[2026-11-27T02:43:49.140193+00:00] query.WARNING: Potential N+1 query detected {"sql": [] []',
      'not a log line',
    ]);

    expect({ converted, skipped }).toEqual({ converted: 0, skipped: 6 });
  });

  it('writes a file the n_plus_one_log reader groups by statement', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'queries-convert-'));
    try {
      const { content } = await convert([
        queryLine({ sql: "SELECT * FROM t WHERE id IN (1, 2, 3) AND name = 'Jane'", count: 6 }),
        queryLine({ sql: "SELECT * FROM t\n  WHERE id IN (4) AND name = 'O''Neil'", count: 9 }),
      ]);
      const path = join(dir, 'n_plus_one_log.log');
      await writeFile(path, content);

      await expect(queryRows(`SELECT statement, sum(repeats)::INTEGER AS repeats FROM ${nPlusOneQueries(path)} GROUP BY statement`)).resolves.toEqual([
        { statement: 'SELECT * FROM t WHERE id IN (?) AND name = ?', repeats: 15 },
      ]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe('normalizeSql', () => {
  it.each([
    ['SELECT t0.id AS id_1 FROM etape t0 WHERE t0.id = ?', 'SELECT t0.id AS id_1 FROM etape t0 WHERE t0.id = ?'],
    ["SELECT (ms.property_values->>'type')::int FROM ms WHERE ms.idx > 10 AND ms.ratio < -1.5", 'SELECT (ms.property_values->>?)::int FROM ms WHERE ms.idx > ? AND ms.ratio < ?'],
    ['SELECT "col1", $1, t2.x FROM t2 WHERE a IN ($1, $2)', 'SELECT "col1", $1, t2.x FROM t2 WHERE a IN ($1, $2)'],
    ['SELECT a\n   FROM b\tWHERE c IN ( ?,? , ? )', 'SELECT a FROM b WHERE c IN (?)'],
  ])('normalizes %s', (sql, expected) => {
    expect(normalizeSql(sql)).toBe(expected);
  });
});
