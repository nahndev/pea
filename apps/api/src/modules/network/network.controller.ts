import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Sse } from '@nestjs/common';
import { ApiBadRequestResponse, ApiConflictResponse, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Permission } from '@tomato/constants';
import type { CurrentUser } from '@tomato/types';
import { AuthUser } from '../../common/decorators/auth-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { CreateSpeedTestRunDto } from './dto/create-speed-test-run.dto';
import { NetworkService } from './network.service';

@ApiTags('network')
@Controller('network')
@RequirePermission(Permission.MANAGER_NETWORK)
export class NetworkController {
  constructor(private readonly networkService: NetworkService) {}

  @Get('speed-test-runs')
  @ApiOkResponse({ description: 'Speed test runs with their results, latest first' })
  findRunPage(@Query() { limit, offset }: PaginationQueryDto) {
    return this.networkService.findRunPage(limit, offset);
  }

  @Post('speed-test-runs')
  @ApiCreatedResponse({ description: 'The run, started in the background' })
  @ApiBadRequestResponse()
  @ApiConflictResponse({ description: 'Another run is going on' })
  createRun(@AuthUser() user: CurrentUser, @Body() dto: CreateSpeedTestRunDto) {
    return this.networkService.createRun(user, dto);
  }

  @Sse('speed-test-runs/:id/events')
  @ApiOkResponse({ description: 'SSE of `SpeedTestEvent`, ending with `done`' })
  events(@Param('id', ParseUUIDPipe) id: string) {
    return this.networkService.events(id);
  }
}
