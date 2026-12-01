import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Permission } from '@tomato/constants';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { DimensionsService } from './dimensions.service';
import { ListDimensionsQueryDto } from './dto/list-dimensions-query.dto';
import { UpdateDimensionDto } from './dto/update-dimension.dto';

@ApiTags('dimensions')
@Controller('dimensions')
@RequirePermission(Permission.MANAGER_DIMENSION)
export class DimensionsController {
  constructor(private readonly dimensionsService: DimensionsService) {}

  @Get()
  @ApiOkResponse()
  findPage(@Query() { type, limit, offset, ordering }: ListDimensionsQueryDto) {
    return this.dimensionsService.findPage({ type }, limit, offset, ordering);
  }

  @Get(':id')
  @ApiOkResponse()
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.dimensionsService.findOne(id);
  }

  @Patch(':id')
  @ApiOkResponse()
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  update(@Param('id', ParseUUIDPipe) id: string, @Body() { alias }: UpdateDimensionDto) {
    return this.dimensionsService.updateAlias(id, alias ?? null);
  }
}
