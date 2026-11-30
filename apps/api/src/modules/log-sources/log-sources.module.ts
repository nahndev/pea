import { Module } from '@nestjs/common';
import { LogSourcesController } from './log-sources.controller';
import { LogSourcesRepository } from './log-sources.repository';
import { LogSourcesService } from './log-sources.service';

@Module({
  controllers: [LogSourcesController],
  providers: [LogSourcesService, LogSourcesRepository],
  exports: [LogSourcesService],
})
export class LogSourcesModule {}
