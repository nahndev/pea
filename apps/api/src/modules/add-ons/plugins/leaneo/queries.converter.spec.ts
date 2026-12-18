import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { queryRows } from '../../../files/duckdb-query';
import { nPlusOneQueries } from '../../../files/n-plus-one-queries';
import { convertWith } from '../../add-ons.testing';
import { createQueryConverter, normalizeSql } from './queries.converter';

const queryLine = (context: Record<string, unknown> = {}, datetime = '2026-11-27T02:43:49.140193+00:00') =>
  `[${datetime}] query.WARNING: Potential N+1 query detected ${JSON.stringify({
    method: 'POST',
    path: '/api/v2/workflow/create',
    count: 8,
    sql: 'SELECT t0.id AS id_1, t0.code AS code_3 FROM ui_control t0 WHERE t0.code = ? LIMIT 1',
    ...context,
  })} []`;

/** Line of the LE-17793 subscriber: one per request, written by the `JsonFormatter` */
const requestLine = (context: Record<string, unknown> = {}) =>
  JSON.stringify({
    message: 'Potential N+1 query detected',
    context: {
      method: 'GET',
      route: 'api_process_get',
      path: '/api/v3/process/12345',
      user_uuid: '0b7c1a52-5e3f-4c4a-9d1e-3f2a6b8c9d01',
      session_hash: '3f9a1c2b4d5e6f70',
      total_queries: 140,
      threshold: 5,
      repeated_queries: { 'SELECT t0.id FROM etape t0 WHERE t0.id = ?': 51, "SELECT * FROM menu_item WHERE code = 'x'": 6 },
      ...context,
    },
    level_name: 'WARNING',
    channel: 'query',
    datetime: '2026-12-18T09:12:03.418204+00:00',
  });

const convert = (lines: string[]) => convertWith(createQueryConverter, lines.join('\n'));

describe('convertQueryLine', () => {
  it('writes one line per repeated statement of a request, without the user', async () => {
    const { content, converted, skipped } = await convert([requestLine()]);

    expect({ converted, skipped }).toEqual({ converted: 2, skipped: 0 });
    expect(content.trim().split('\n').map((line) => JSON.parse(line))).toEqual([
      {
        '@timestamp': '2026-12-18T09:12:03.418Z',
        'http.request.method': 'GET',
        'url.path': '/api/v3/process/{id}',
        'db.query.text': 'SELECT t0.id FROM etape t0 WHERE t0.id = ?',
        'db.query.count': 51,
      },
      {
        '@timestamp': '2026-12-18T09:12:03.418Z',
        'http.request.method': 'GET',
        'url.path': '/api/v3/process/{id}',
        'db.query.text': 'SELECT * FROM menu_item WHERE code = ?',
        'db.query.count': 6,
      },
    ]);
  });

  it('keeps the valid statements of a request and skips a request without any', async () => {
    const { content, converted, skipped } = await convert([
      requestLine({ repeated_queries: { ' ': 7, 'SELECT 1': 0, 'SELECT 2': '9', 'SELECT 3': 5 } }),
      requestLine({ repeated_queries: { 'SELECT 1': 0 } }),
    ]);

    expect({ converted, skipped }).toEqual({ converted: 1, skipped: 1 });
    expect(JSON.parse(content)).toMatchObject({ 'db.query.text': 'SELECT ?', 'db.query.count': 5 });
  });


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
