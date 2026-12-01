import { describe, expect, it } from 'vitest';
import type { SubjectView } from '@tomato/types';
import { expandSubject, resolveLookupText, resolveSubjectText, toLookupDisplays } from './lookup-text';

const at = '2026-12-01T00:00:00.000Z';
const displays = toLookupDisplays([
  { id: '1', key: 'tid', value: '12121212121', display: 'Acme', createdAt: at, updatedAt: at },
  { id: '2', key: 'aid', value: '12121212121', display: 'Someone', createdAt: at, updatedAt: at },
]);

describe('resolveLookupText', () => {
  it('replaces a context token by the display of its key and value', () => {
    expect(resolveLookupText('P95 duration of [context:tid:12121212121]', displays)).toBe('P95 duration of Acme');
  });

  it('keeps a token without lookup and other text', () => {
    expect(resolveLookupText('[context:tid:404] [page-load][route] /agenda', displays)).toBe('[context:tid:404] [page-load][route] /agenda');
  });

  it('replaces every token', () => {
    expect(resolveLookupText('[context:tid:12121212121] / [context:aid:12121212121]', displays)).toBe('Acme / Someone');
  });
});

describe('resolveSubjectText', () => {
  const tenant: SubjectView = { uuid: '11111111-1111-5111-8111-111111111111', type: 'CONTEXT', description: '[context:tid:12121212121]', name: '12121212121', context: 'tid' };
  const page: SubjectView = { uuid: '22222222-2222-5222-8222-222222222222', type: 'PAGE', description: '[page-load][route] /agenda', name: '/agenda', context: '[page-load][route]' };
  const composite: SubjectView = {
    uuid: '33333333-3333-5333-8333-333333333333',
    type: 'COMPOSITE',
    description: `[subject:${tenant.uuid}] [subject:${page.uuid}]`,
    name: '12121212121 · /agenda',
    context: 'tid · [page-load][route]',
    parts: [tenant, page],
  };

  it('expands the parts of a composite subject, then resolves their lookups', () => {
    expect(resolveSubjectText(composite, displays)).toBe('Acme [page-load][route] /agenda');
    expect(expandSubject(composite)).toBe('[context:tid:12121212121] [page-load][route] /agenda');
  });

  it('resolves a subject without parts as its description', () => {
    expect(resolveSubjectText(tenant, displays)).toBe('Acme');
  });
});
