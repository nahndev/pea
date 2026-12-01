import { SubjectType } from '@tomato/constants';
import { createCompositeSubject, createDimensionSubject, createErrorSubject, createSubject, DEFAULT_SUBJECT, subjectUuids, summarizeSubject, toSubjectView } from './subject';

describe('createSubject', () => {
  it('derives a stable uuid-v5 from the type and description', () => {
    expect(createSubject(SubjectType.API, 'GET /api/cart')).toEqual({
      type: SubjectType.API,
      uuid: '1774ce23-c32c-58aa-9b40-bd08fcfdb938',
      description: 'GET /api/cart',
      name: 'GET /api/cart',
      qualifier: '',
    });
  });

  it('gives different uuids to different descriptions and types', () => {
    const api = createSubject(SubjectType.API, 'users');
    expect(createSubject(SubjectType.API, 'orders').uuid).not.toBe(api.uuid);
    expect(createSubject(SubjectType.PAGE, 'users').uuid).not.toBe(api.uuid);
  });

  it('truncates a long summary but keeps the full description', () => {
    const statement = `SELECT * FROM users WHERE id IN (${'?, '.repeat(60)}?)`;
    const query = createSubject(SubjectType.QUERY, statement);

    expect(query.description).toBe(statement);
    expect(query.qualifier).toHaveLength(120);
    expect(query.qualifier.endsWith('…')).toBe(true);
  });
});

describe('createErrorSubject', () => {
  it('keeps the uuid of the group and uses the type and location as summary', () => {
    expect(createErrorSubject('api: A at src/A.php:1', 'A', 'src/A.php:1')).toEqual({
      ...createSubject(SubjectType.ERROR, 'api: A at src/A.php:1'),
      name: 'A',
      qualifier: 'src/A.php:1',
    });
  });

  it('falls back to the group without type nor location', () => {
    expect(createErrorSubject('B', null, null)).toMatchObject({ name: 'B', qualifier: '' });
  });
});

describe('summarizeSubject', () => {
  it.each([
    ['SELECT u.id FROM `users` u WHERE u.id = ?', 'SELECT users'],
    ['select * from orders', 'SELECT orders'],
    ['INSERT INTO "logs" (id) VALUES (?)', 'INSERT logs'],
    ['UPDATE carts SET total = ? WHERE id = ?', 'UPDATE carts'],
    ['DELETE FROM items WHERE id = ?', 'DELETE items'],
    ['SHOW TABLES', 'SHOW'],
  ])('names the query %s by its verb and table', (statement, name) => {
    expect(summarizeSubject(SubjectType.QUERY, statement)).toEqual({ name, qualifier: statement });
  });

  it('splits a page into its route and kind', () => {
    expect(summarizeSubject(SubjectType.PAGE, '[page-load][spa] /checkout')).toEqual({ name: '/checkout', qualifier: '[page-load][spa]' });
  });

  it('keeps other subjects whole', () => {
    expect(summarizeSubject(SubjectType.API, 'GET /api/cart')).toEqual({ name: 'GET /api/cart', qualifier: '' });
  });
});

describe('toSubjectView', () => {
  it('falls back to the description for a subject saved without summary', () => {
    expect(toSubjectView({ uuid: 'su-1', type: 'API', description: 'GET /api/cart', name: '', qualifier: '' })).toMatchObject({ name: 'GET /api/cart' });
  });
});

describe('DEFAULT_SUBJECT', () => {
  it('keeps the uuid seeded by the add_default_subject migration', () => {
    expect(DEFAULT_SUBJECT).toEqual({
      type: SubjectType.DEFAULT,
      uuid: '0dd4c91b-3232-5445-a3e8-e8bcf153b4a9',
      description: 'All requests',
      name: 'All requests',
      qualifier: '',
    });
  });
});

describe('createCompositeSubject', () => {
  const query = createSubject(SubjectType.QUERY, 'SELECT * FROM users WHERE id = ?');
  const endpoint = createSubject(SubjectType.API, 'GET /api/users');

  it('refers to its parts by [subject:<uuid>] and names them in order', () => {
    const composite = createCompositeSubject([query, endpoint]);

    expect(composite).toMatchObject({
      type: SubjectType.COMPOSITE,
      description: `[subject:${query.uuid}] · [subject:${endpoint.uuid}]`,
      name: 'SELECT users · GET /api/users',
      qualifier: 'SELECT * FROM users WHERE id = ?',
      parts: [query, endpoint],
    });
    expect(createCompositeSubject([query, endpoint]).uuid).toBe(composite.uuid);
    expect(createCompositeSubject([endpoint, query]).uuid).not.toBe(composite.uuid);
  });

  it('matches its own uuid and the ones of its parts', () => {
    const composite = createCompositeSubject([query, endpoint]);
    expect(subjectUuids(composite)).toEqual([composite.uuid, query.uuid, endpoint.uuid]);
    expect(subjectUuids(endpoint)).toEqual([endpoint.uuid]);
  });
});

describe('createDimensionSubject', () => {
  it('names a dimension value after its value, qualified by its type', () => {
    expect(createDimensionSubject({ type: 'tid', value: '42' })).toMatchObject({ type: SubjectType.DIMENSION, description: '[dimension:tid:42]', name: '42', qualifier: 'tid' });
  });
});
