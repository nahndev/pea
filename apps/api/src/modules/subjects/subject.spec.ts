import { SubjectType } from '@tomato/constants';
import { createCompositeSubject, createContextSubject, createErrorSubject, createSubject, DEFAULT_SUBJECT, subjectUuids, summarizeSubject, toSubjectView } from './subject';

describe('createSubject', () => {
  it('derives a stable uuid-v5 from the type and description', () => {
    expect(createSubject(SubjectType.API, 'GET /api/cart')).toEqual({
      type: SubjectType.API,
      uuid: '1774ce23-c32c-58aa-9b40-bd08fcfdb938',
      description: 'GET /api/cart',
      name: 'GET /api/cart',
      context: '',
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
    expect(query.context).toHaveLength(120);
    expect(query.context.endsWith('…')).toBe(true);
  });
});

describe('createErrorSubject', () => {
  it('keeps the uuid of the group and uses the type and location as summary', () => {
    expect(createErrorSubject('api: A at src/A.php:1', 'A', 'src/A.php:1')).toEqual({
      ...createSubject(SubjectType.ERROR, 'api: A at src/A.php:1'),
      name: 'A',
      context: 'src/A.php:1',
    });
  });

  it('falls back to the group without type nor location', () => {
    expect(createErrorSubject('B', null, null)).toMatchObject({ name: 'B', context: '' });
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
    expect(summarizeSubject(SubjectType.QUERY, statement)).toEqual({ name, context: statement });
  });

  it('splits a page into its route and kind', () => {
    expect(summarizeSubject(SubjectType.PAGE, '[page-load][spa] /checkout')).toEqual({ name: '/checkout', context: '[page-load][spa]' });
  });

  it('splits a context into its value and key', () => {
    expect(summarizeSubject(SubjectType.CONTEXT, '[context:tid:33c1bde5]')).toEqual({ name: '33c1bde5', context: 'tid' });
  });

  it('keeps other subjects whole', () => {
    expect(summarizeSubject(SubjectType.API, 'GET /api/cart')).toEqual({ name: 'GET /api/cart', context: '' });
  });
});

describe('toSubjectView', () => {
  it('falls back to the description for a subject saved without summary', () => {
    expect(toSubjectView({ uuid: 'su-1', type: 'API', description: 'GET /api/cart', name: '', context: '' })).toMatchObject({ name: 'GET /api/cart' });
  });
});

describe('DEFAULT_SUBJECT', () => {
  it('keeps the uuid seeded by the add_default_subject migration', () => {
    expect(DEFAULT_SUBJECT).toEqual({
      type: SubjectType.DEFAULT,
      uuid: '0dd4c91b-3232-5445-a3e8-e8bcf153b4a9',
      description: 'All requests',
      name: 'All requests',
      context: '',
    });
  });
});

describe('createCompositeSubject', () => {
  const tenant = createContextSubject('tid', '12121212121');
  const page = createSubject(SubjectType.PAGE, '[page-load][route] /agenda');

  it('refers to its parts by [subject:<uuid>] and names them in order', () => {
    const composite = createCompositeSubject([tenant, page]);

    expect(composite).toMatchObject({
      type: SubjectType.COMPOSITE,
      description: `[subject:${tenant.uuid}] [subject:${page.uuid}]`,
      name: '12121212121 · /agenda',
      context: 'tid · [page-load][route]',
      parts: [tenant, page],
    });
    expect(createCompositeSubject([tenant, page]).uuid).toBe(composite.uuid);
    expect(createCompositeSubject([page, tenant]).uuid).not.toBe(composite.uuid);
  });

  it('matches its own uuid and the ones of its parts', () => {
    const composite = createCompositeSubject([tenant, page]);
    expect(subjectUuids(composite)).toEqual([composite.uuid, tenant.uuid, page.uuid]);
    expect(subjectUuids(page)).toEqual([page.uuid]);
  });
});
