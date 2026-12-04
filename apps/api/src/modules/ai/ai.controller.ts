import { All, Controller, Next, Req, Res } from '@nestjs/common';
import { ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import { Permission } from '@tomato/constants';
import type { NextFunction, Request, Response } from 'express';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { AiService } from './ai.service';

@ApiTags('ai')
@Controller('ai')
@RequirePermission(Permission.MANAGER_PLATFORM)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  /** CopilotKit gateway; the runtime writes the response */
  @All(['copilotkit', 'copilotkit/*path'])
  @ApiExcludeEndpoint()
  handle(@Req() req: Request, @Res() res: Response, @Next() next: NextFunction) {
    this.aiService.handle(req, res, next);
  }
}
