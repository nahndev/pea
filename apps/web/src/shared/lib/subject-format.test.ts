import { SubjectType } from '@tomato/constants';
import { describe, expect, it } from 'vitest';
import { detectSubjectFormat, formatSql, parseEndpoint } from './subject-format';
import { SubjectFormat } from './subject-format.constants';

describe('detectSubjectFormat', () => {
  it('reads the subject type', () => {
    expect(detectSubjectFormat(SubjectType.QUERY, 'INSERT INTO profil (id) VALUES (?)')).toBe(SubjectFormat.SQL);
    expect(detectSubjectFormat(SubjectType.API, 'POST /api/platform/clients')).toBe(SubjectFormat.API);
    expect(detectSubjectFormat(SubjectType.ERROR, 'app: App\\Message\\ProcessMessage at src/Foo.php:12')).toBe(SubjectFormat.LOG);
  });

  it('falls back to the text', () => {
    expect(detectSubjectFormat(SubjectType.COMPOSITE, 'select id from users')).toBe(SubjectFormat.SQL);
    expect(detectSubjectFormat(SubjectType.DEFAULT, 'GET /health')).toBe(SubjectFormat.API);
    expect(detectSubjectFormat(SubjectType.PAGE, '[tenant] /admin/users')).toBe(SubjectFormat.TEXT);
  });

  it('tells a DELETE endpoint from a DELETE statement', () => {
    expect(detectSubjectFormat(SubjectType.API, 'DELETE /api/users/{id}')).toBe(SubjectFormat.API);
    expect(detectSubjectFormat(SubjectType.QUERY, 'DELETE FROM users WHERE id = ?')).toBe(SubjectFormat.SQL);
  });

  it('keeps an API subject without a route as text', () => {
    expect(detectSubjectFormat(SubjectType.API, 'unknown')).toBe(SubjectFormat.TEXT);
  });
});

describe('parseEndpoint', () => {
  it('splits the method from the URL', () => {
    expect(parseEndpoint('GET /api/process/generate-pdf-wopi/{id}')).toEqual({ method: 'GET', url: '/api/process/generate-pdf-wopi/{id}' });
  });
});

describe('formatSql', () => {
  it('puts clauses on their own lines and keeps placeholders', () => {
    expect(formatSql('SELECT t0.id AS id_1 FROM profil t0 WHERE t0.client_id = ?')).toBe(
      'SELECT\n  t0.id AS id_1\nFROM\n  profil t0\nWHERE\n  t0.client_id = ?',
    );
  });

  it('returns the text as is when it is not SQL', () => {
    expect(formatSql('not ( sql')).toBe('not ( sql');
  });
});
