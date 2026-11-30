import { Module } from '@nestjs/common';
import { AddOnsModule } from '../add-ons/add-ons.module';
import { LogSourcesModule } from '../log-sources/log-sources.module';
import { ReposModule } from '../repos/repos.module';
import { JobsController } from './jobs.controller';
import { JobsRepository } from './jobs.repository';
import { JobsService } from './jobs.service';

@Module({
  imports: [LogSourcesModule, ReposModule, AddOnsModule],
  controllers: [JobsController],
  providers: [JobsService, JobsRepository],
  exports: [JobsService],
})
export class JobsModule {}
