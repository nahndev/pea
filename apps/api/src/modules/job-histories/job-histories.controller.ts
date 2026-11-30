import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiAcceptedResponse, ApiConflictResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { JobTrigger, Permission } from '@tomato/constants';
import type { CurrentUser } from '@tomato/types';
import { AuthUser } from '../../common/decorators/auth-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CreateJobHistoryDto } from './dto/create-job-history.dto';
import { ListJobHistoriesQueryDto } from './dto/list-job-histories-query.dto';
import { JobHistoriesService } from './job-histories.service';

@ApiTags('jobs')
@Controller('job-histories')
@RequirePermission(Permission.MANAGER_JOB)
export class JobHistoriesController {
  constructor(private readonly jobHistoriesService: JobHistoriesService) {}

  @Get()
  @ApiOkResponse()
  findPage(@Query() query: ListJobHistoriesQueryDto) {
    return this.jobHistoriesService.findPage(query);
  }

  /** Runs the job now */
  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiAcceptedResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse()
  create(@Body() { jobId }: CreateJobHistoryDto, @AuthUser() user: CurrentUser) {
    return this.jobHistoriesService.start(jobId, JobTrigger.MANUAL, user);
  }

  @Get(':id')
  @ApiOkResponse()
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.jobHistoriesService.findOne(id);
  }
}
