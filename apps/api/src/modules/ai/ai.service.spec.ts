import { UnprocessableEntityException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '@tomato/config';
import { AiAgent } from '@tomato/constants';
import type { NextFunction, Request, Response } from 'express';
import { AiService } from './ai.service';

const handler = jest.fn();
const BuiltInAgent = jest.fn();
const createCopilotExpressHandler = jest.fn((_params: unknown) => handler);

jest.mock('@copilotkit/runtime/v2', () => ({
  BuiltInAgent: jest.fn((config: unknown) => BuiltInAgent(config)),
  CopilotRuntime: jest.fn((options: unknown) => ({ options })),
}));
jest.mock('@copilotkit/runtime/v2/express', () => ({
  createCopilotExpressHandler: (params: unknown) => createCopilotExpressHandler(params),
}));

const configWith = (key?: string) =>
  ({ get: (name: keyof Env) => ({ GEMINI_API_KEY: key, GEMINI_MODEL: 'gemini-test' })[name as string] }) as unknown as ConfigService<Env, true>;
const req = {} as Request;
const res = {} as Response;
const next = jest.fn() as NextFunction;

describe('AiService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws AI_NOT_CONFIGURED without GEMINI_API_KEY', () => {
    const service = new AiService(configWith());
    expect(() => service.handle(req, res, next)).toThrow(UnprocessableEntityException);
    expect(createCopilotExpressHandler).not.toHaveBeenCalled();
  });

  it('passes the request to the CopilotKit runtime with the Gemini key', () => {
    const service = new AiService(configWith('gemini-key'));
    service.handle(req, res, next);
    expect(BuiltInAgent).toHaveBeenCalledWith(expect.objectContaining({ apiKey: 'gemini-key', model: 'google/gemini-test' }));
    expect(createCopilotExpressHandler).toHaveBeenCalledWith(expect.objectContaining({ basePath: '/rest/ai/copilotkit' }));
    expect(handler).toHaveBeenCalledWith(req, res, next);
  });

  it('serves the template editor agent', () => {
    new AiService(configWith('gemini-key'));
    const [[{ runtime }]] = createCopilotExpressHandler.mock.calls as unknown as [[{ runtime: { options: { agents: Record<string, unknown> } } }]];
    expect(Object.keys(runtime.options.agents)).toEqual([AiAgent.TEMPLATE_EDITOR]);
  });
});
