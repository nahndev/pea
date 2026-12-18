import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBadRequestResponse, ApiConflictResponse, ApiCreatedResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Permission } from '@tomato/constants';
import type { CurrentUser } from '@tomato/types';
import { AuthUser } from '../../common/decorators/auth-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CreateTodoTagDto } from './dto/create-todo-tag.dto';
import { UpdateTodoTagDto } from './dto/update-todo-tag.dto';
import { TodoTagsService } from './todo-tags.service';

@ApiTags('todos')
@Controller('todo-tags')
@RequirePermission(Permission.MANAGER_TODO)
export class TodoTagsController {
  constructor(private readonly todoTagsService: TodoTagsService) {}

  @Get()
  @ApiOkResponse({ description: 'Tags of the current user, by name' })
  list(@AuthUser() user: CurrentUser) {
    return this.todoTagsService.list(user);
  }

  @Post()
  @ApiCreatedResponse()
  @ApiBadRequestResponse()
  @ApiConflictResponse()
  create(@AuthUser() user: CurrentUser, @Body() dto: CreateTodoTagDto) {
    return this.todoTagsService.create(user, dto);
  }

  @Patch(':id')
  @ApiOkResponse()
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse()
  update(@AuthUser() user: CurrentUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTodoTagDto) {
    return this.todoTagsService.update(user, id, dto);
  }
}
