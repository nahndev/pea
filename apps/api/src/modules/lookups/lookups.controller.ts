import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiConflictResponse, ApiCreatedResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Permission } from '@tomato/constants';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CreateLookupDto } from './dto/create-lookup.dto';
import { ListLookupsQueryDto } from './dto/list-lookups-query.dto';
import { UpdateLookupDto } from './dto/update-lookup.dto';
import { LookupsService } from './lookups.service';

@ApiTags('lookups')
@Controller('lookups')
@RequirePermission(Permission.MANAGER_LOOKUP)
export class LookupsController {
  constructor(private readonly lookupsService: LookupsService) {}

  @Get()
  @RequirePermission(Permission.MANAGER_LOOKUP, Permission.REPO_VIEW)
  @ApiOkResponse()
  findAll(@Query() { ordering }: ListLookupsQueryDto) {
    return this.lookupsService.findAll(ordering);
  }

  @Post()
  @ApiCreatedResponse()
  @ApiBadRequestResponse()
  @ApiConflictResponse()
  create(@Body() dto: CreateLookupDto) {
    return this.lookupsService.create(dto);
  }

  @Get(':id')
  @ApiOkResponse()
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.lookupsService.findOne(id);
  }

  @Patch(':id')
  @ApiOkResponse()
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse()
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLookupDto) {
    return this.lookupsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.lookupsService.remove(id);
  }
}
