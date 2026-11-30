import { Body, Controller, HttpCode, HttpStatus, Patch, Put, Req } from '@nestjs/common';
import { ApiBadRequestResponse, ApiConflictResponse, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { SESSION_COOKIE } from '@tomato/constants';
import type { CurrentUser } from '@tomato/types';
import type { Request } from 'express';
import { AuthUser } from '../../common/decorators/auth-user.decorator';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateCurrentUserDto } from './dto/update-current-user.dto';
import { UsersService } from './users.service';

/** The signed-in user's own account, open to every user */
@ApiTags('sessions')
@Controller('sessions/current')
export class CurrentUserController {
  constructor(private readonly usersService: UsersService) {}

  @Patch()
  @ApiOkResponse()
  @ApiBadRequestResponse()
  @ApiConflictResponse()
  update(@AuthUser() user: CurrentUser, @Body() dto: UpdateCurrentUserDto) {
    return this.usersService.update(user.id, dto);
  }

  @Put('password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiBadRequestResponse()
  changePassword(@AuthUser() user: CurrentUser, @Body() dto: ChangePasswordDto, @Req() request: Request) {
    return this.usersService.changePassword(user.id, dto, request.cookies?.[SESSION_COOKIE] as string | undefined);
  }
}
