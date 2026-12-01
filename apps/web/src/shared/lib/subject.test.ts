import type { SubjectView } from '@tomato/types';
import { describe, expect, it } from 'vitest';
import { expandSubject } from './subject';

describe('expandSubject', () => {
  const page: SubjectView = { uuid: '11111111-1111-5111-8111-111111111111', type: 'PAGE', description: '[page-load][route] /agenda', name: '/agenda', qualifier: '[page-load][route]' };
  const tenant: SubjectView = { uuid: '22222222-2222-5222-8222-222222222222', type: 'DIMENSION', description: '[dimension:tid:42]', name: '42', qualifier: 'tid', alias: null };
  const pageOnTenant = (part: SubjectView): SubjectView => ({
    uuid: '33333333-3333-5333-8333-333333333333',
    type: 'COMPOSITE',
    description: `[subject:${page.uuid}] · [subject:${part.uuid}]`,
    name: '/agenda · 42',
    qualifier: '[page-load][route] · tid',
    parts: [page, part],
  });

  it('shows the alias of a dimension part instead of its token', () => {
    expect(expandSubject(pageOnTenant({ ...tenant, alias: 'Acme' }))).toBe('[page-load][route] /agenda · Acme');
  });

  it('shows the type and id of a dimension part without alias', () => {
    expect(expandSubject(pageOnTenant(tenant))).toBe('[page-load][route] /agenda · tid:42');
  });

  it('keeps the description of a subject without parts', () => {
    expect(expandSubject(page)).toBe('[page-load][route] /agenda');
  });
});
