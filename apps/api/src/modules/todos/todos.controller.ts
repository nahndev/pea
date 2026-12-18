import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiConflictResponse, ApiCreatedResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Permission } from '@tomato/constants';
import type { CurrentUser } from '@tomato/types';
import { AuthUser } from '../../common/decorators/auth-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CreateTodoDto } from './dto/create-todo.dto';
import { ListTodoHistoryQueryDto } from './dto/list-todo-history-query.dto';
import { ListTodosQueryDto } from './dto/list-todos-query.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { TodosService } from './todos.service';

@ApiTags('todos')
@Controller('todos')
@RequirePermission(Permission.MANAGER_TODO)
export class TodosController {
  constructor(private readonly todosService: TodosService) {}

  @Get()
  @ApiOkResponse({ description: 'Todos of the range, plus every open todo' })
  @ApiBadRequestResponse()
  list(@AuthUser() user: CurrentUser, @Query() query: ListTodosQueryDto) {
    return this.todosService.list(user, query);
  }

  @Get('history')
  @ApiOkResponse({ description: 'Todos completed before `before`, latest first' })
  history(@AuthUser() user: CurrentUser, @Query() query: ListTodoHistoryQueryDto) {
    return this.todosService.history(user, query);
  }

  @Post()
  @ApiCreatedResponse()
  @ApiBadRequestResponse()
  create(@AuthUser() user: CurrentUser, @Body() dto: CreateTodoDto) {
    return this.todosService.create(user, dto);
  }

  @Patch(':id')
  @ApiOkResponse()
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse()
  update(@AuthUser() user: CurrentUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTodoDto) {
    return this.todosService.update(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(@AuthUser() user: CurrentUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.todosService.remove(user, id);
  }
}
