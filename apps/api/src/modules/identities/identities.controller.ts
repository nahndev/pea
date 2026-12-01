import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Permission } from '@tomato/constants';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { IdentitiesService } from './identities.service';
import { ListIdentitiesQueryDto } from './dto/list-identities-query.dto';
import { UpdateIdentityDto } from './dto/update-identity.dto';

@ApiTags('identities')
@Controller('identities')
@RequirePermission(Permission.MANAGER_IDENTITY)
export class IdentitiesController {
  constructor(private readonly identitiesService: IdentitiesService) {}

  @Get()
  @ApiOkResponse()
  findPage(@Query() { type, limit, offset, ordering }: ListIdentitiesQueryDto) {
    return this.identitiesService.findPage({ type }, limit, offset, ordering);
  }

  @Get(':id')
  @ApiOkResponse()
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.identitiesService.findOne(id);
  }

  @Patch(':id')
  @ApiOkResponse()
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  update(@Param('id', ParseUUIDPipe) id: string, @Body() { alias }: UpdateIdentityDto) {
    return this.identitiesService.updateAlias(id, alias ?? null);
  }
}
