import { Module } from '@nestjs/common';
import { AnalysesModule } from '../analyses/analyses.module';
import { AnalysisResultModule } from '../analysis-result/analysis-result.module';
import { FilesModule } from '../files/files.module';
import { JobsModule } from '../jobs/jobs.module';
import { LogSourcesModule } from '../log-sources/log-sources.module';
import { JobHistoriesController } from './job-histories.controller';
import { JobHistoriesRepository } from './job-histories.repository';
import { JobHistoriesService } from './job-histories.service';
import { JobRunnerService } from './job-runner.service';
import { JobSchedulerService } from './job-scheduler.service';

@Module({
  imports: [JobsModule, LogSourcesModule, FilesModule, AnalysesModule, AnalysisResultModule],
  controllers: [JobHistoriesController],
  providers: [JobHistoriesService, JobHistoriesRepository, JobRunnerService, JobSchedulerService],
})
export class JobHistoriesModule {}
