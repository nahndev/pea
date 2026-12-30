import type { ApiTool } from './mcp-tools';

export type JsonSchema = { [key: string]: unknown };
interface ObjectSchema extends JsonSchema {
  type: 'object';
  properties: Record<string, JsonSchema>;
  required: string[];
}

interface Parameter {
  name: string;
  in: string;
  required?: boolean;
  schema?: JsonSchema;
}
interface Operation {
  parameters?: Parameter[];
  requestBody?: { content: Record<string, { schema: JsonSchema }> };
}
export interface OpenApiDocument {
  paths: Record<string, Record<string, Operation>>;
  components?: { schemas?: Record<string, JsonSchema> };
}

export interface ToolRequest {
  /** With its query string */
  path: string;
  body?: Record<string, unknown>;
}

const REF_PREFIX = '#/components/schemas/';
/** Sent as one text such as `-createdAt,name`; the document says a list */
const ORDERING = 'ordering';

const findOperation = (document: OpenApiDocument, { method, path }: ApiTool): Operation => {
  const operation = document.paths[`/rest${path}`]?.[method.toLowerCase()];
  if (!operation) throw new Error(`${method} ${path} is not in the OpenAPI document`);
  return operation;
};

/** Replaces every `$ref` by its schema */
function inline(document: OpenApiDocument, value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => inline(document, item));
  if (typeof value !== 'object' || value === null) return value;
  const { $ref: ref, ...rest } = value as JsonSchema;
  const resolved = typeof ref === 'string' ? document.components?.schemas?.[ref.replace(REF_PREFIX, '')] : undefined;
  if (resolved) return inline(document, { ...resolved, ...rest });
  return Object.fromEntries(Object.entries(rest).map(([key, item]) => [key, inline(document, item)]));
}

const bodySchema = (document: OpenApiDocument, operation: Operation) =>
  inline(document, operation.requestBody?.content['application/json']?.schema ?? {}) as Partial<ObjectSchema>;

/** Path, query and body fields side by side */
export function toInputSchema(document: OpenApiDocument, tool: ApiTool): ObjectSchema {
  const operation = findOperation(document, tool);
  const parameters = operation.parameters ?? [];
  const body = bodySchema(document, operation);
  return {
    type: 'object',
    properties: {
      ...Object.fromEntries(
        parameters.map(({ name, schema }) => [
          name,
          name === ORDERING ? { type: 'string' } : (inline(document, schema ?? { type: 'string' }) as JsonSchema),
        ]),
      ),
      ...body.properties,
    },
    // Query parameters have defaults in the api
    required: [...parameters.filter((parameter) => parameter.in === 'path').map(({ name }) => name), ...(body.required ?? [])],
    additionalProperties: false,
  };
}

export function toRequest(document: OpenApiDocument, tool: ApiTool, input: Record<string, unknown>): ToolRequest {
  const operation = findOperation(document, tool);
  const rest = { ...input };
  const query = new URLSearchParams();
  let path = `/rest${tool.path}`;
  for (const { name, in: place } of operation.parameters ?? []) {
    const value = rest[name];
    delete rest[name];
    if (place === 'path') path = path.replace(`{${name}}`, encodePathValue(value));
    else if (value !== undefined && value !== null) [value].flat().forEach((item) => query.append(name, String(item)));
  }
  return {
    path: query.size ? `${path}?${query}` : path,
    ...(operation.requestBody && { body: rest }),
  };
}

/** `.` and `..` would lead to another route */
function encodePathValue(value: unknown): string {
  const text = String(value ?? '');
  if (/^\.{0,2}$/.test(text)) throw new Error('A path value is missing or invalid');
  return encodeURIComponent(text);
}
