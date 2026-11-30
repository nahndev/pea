import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiConflictResponse, ApiCreatedResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Permission } from '@tomato/constants';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CreateLogSourceDto } from './dto/create-log-source.dto';
import { ListLogSourcesQueryDto } from './dto/list-log-sources-query.dto';
import { UpdateLogSourceDto } from './dto/update-log-source.dto';
import { LogSourcesService } from './log-sources.service';

@ApiTags('log-sources')
@Controller('log-sources')
@RequirePermission(Permission.MANAGER_LOG_SOURCE)
export class LogSourcesController {
  constructor(private readonly logSourcesService: LogSourcesService) {}

  @Get()
  @RequirePermission(Permission.MANAGER_LOG_SOURCE, Permission.MANAGER_JOB)
  @ApiOkResponse()
  findAll(@Query() { ordering }: ListLogSourcesQueryDto) {
    return this.logSourcesService.findAll(ordering);
  }

  @Post()
  @ApiCreatedResponse()
  @ApiBadRequestResponse()
  @ApiConflictResponse()
  create(@Body() dto: CreateLogSourceDto) {
    return this.logSourcesService.create(dto);
  }

  @Get(':id')
  @ApiOkResponse()
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.logSourcesService.findOne(id);
  }

  @Patch(':id')
  @ApiOkResponse()
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse()
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLogSourceDto) {
    return this.logSourcesService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse()
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.logSourcesService.remove(id);
  }
}
