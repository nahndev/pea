import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BuiltInAgent, CopilotRuntime } from '@copilotkit/runtime/v2';
import { createCopilotExpressHandler, type CopilotExpressRouter } from '@copilotkit/runtime/v2/express';
import type { Env } from '@tomato/config';
import { AiAgent, ErrorCode } from '@tomato/constants';
import type { NextFunction, Request, Response } from 'express';
import { AI_BASE_PATH, TEMPLATE_EDITOR_PROMPT } from './ai.constants';

/** CopilotKit runtime of the AI agents, on Gemini */
@Injectable()
export class AiService {
  private readonly handler: CopilotExpressRouter | null;

  constructor(configService: ConfigService<Env, true>) {
    const apiKey = configService.get('GEMINI_API_KEY', { infer: true });
    this.handler = apiKey ? this.createHandler(apiKey, `google/${configService.get('GEMINI_MODEL', { infer: true })}`) : null;
  }

  handle(req: Request, res: Response, next: NextFunction): void {
    if (!this.handler) throw new UnprocessableEntityException({ code: ErrorCode.AI_NOT_CONFIGURED });
    this.handler(req, res, next);
  }

  private createHandler(apiKey: string, model: string): CopilotExpressRouter {
    const runtime = new CopilotRuntime({
      agents: {
        [AiAgent.TEMPLATE_EDITOR]: new BuiltInAgent({ model, apiKey, prompt: TEMPLATE_EDITOR_PROMPT }),
      },
    });
    return createCopilotExpressHandler({ runtime, basePath: AI_BASE_PATH, cors: false, activateChannels: false });
  }
}
