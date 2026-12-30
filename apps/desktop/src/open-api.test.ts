import { describe, expect, it } from 'vitest';
import type { ApiTool } from './mcp-tools';
import { type OpenApiDocument, toInputSchema, toRequest } from './open-api';

const id = { name: 'id', in: 'path', required: true, schema: { type: 'string' } };
const document: OpenApiDocument = {
  paths: {
    '/rest/items': {
      get: {
        parameters: [
          { name: 'ordering', in: 'query', schema: { type: 'array', items: { type: 'string' } } },
          { name: 'limit', in: 'query', required: true, schema: { type: 'number', default: 20 } },
          { name: 'pick', in: 'query', schema: { type: 'array', items: { type: 'string' } } },
        ],
      },
    },
    '/rest/items/{id}': {
      get: { parameters: [id] },
      patch: { parameters: [id], requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Item' } } } } },
    },
  },
  components: {
    schemas: {
      Item: { type: 'object', required: ['config'], properties: { config: { $ref: '#/components/schemas/Config' } } },
      Config: { type: 'object', properties: { limit: { type: 'number' } } },
    },
  },
};
const list: ApiTool = { name: 'list', description: '', method: 'GET', path: '/items' };
const get: ApiTool = { name: 'get', description: '', method: 'GET', path: '/items/{id}' };
const update: ApiTool = { name: 'update', description: '', method: 'PATCH', path: '/items/{id}' };

describe('toInputSchema', () => {
  it('puts path and body fields together, without references', () => {
    expect(toInputSchema(document, update)).toEqual({
      type: 'object',
      properties: { id: { type: 'string' }, config: { type: 'object', properties: { limit: { type: 'number' } } } },
      required: ['id', 'config'],
      additionalProperties: false,
    });
  });

  it('keeps query parameters optional and the ordering a text', () => {
    const { properties, required } = toInputSchema(document, list);
    expect(required).toEqual([]);
    expect(properties.ordering).toEqual({ type: 'string' });
  });

  it('throws for a route the api does not have', () => {
    expect(() => toInputSchema(document, { ...list, path: '/gone' })).toThrow();
  });
});

describe('toRequest', () => {
  it('splits the input into path and body', () => {
    expect(toRequest(document, update, { id: 'a/b', config: { limit: 1 } })).toEqual({
      path: '/rest/items/a%2Fb',
      body: { config: { limit: 1 } },
    });
  });

  it('repeats list values in the query', () => {
    expect(toRequest(document, list, { limit: 5, pick: ['a', 'b'] })).toEqual({ path: '/rest/items?limit=5&pick=a&pick=b' });
  });

  it.each([undefined, '', '.', '..'])('rejects the path value %j', (value) => {
    expect(() => toRequest(document, get, { id: value })).toThrow();
  });
});
