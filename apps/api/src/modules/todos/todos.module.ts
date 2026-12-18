import { Module } from '@nestjs/common';
import { TodoTagsController } from './todo-tags.controller';
import { TodoTagsService } from './todo-tags.service';
import { TodosController } from './todos.controller';
import { TodosRepository } from './todos.repository';
import { TodosService } from './todos.service';

@Module({
  controllers: [TodosController, TodoTagsController],
  providers: [TodosService, TodoTagsService, TodosRepository],
})
export class TodosModule {}
