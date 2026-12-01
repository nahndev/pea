import { Module } from '@nestjs/common';
import { DimensionsModule } from '../dimensions/dimensions.module';
import { IssuesModule } from '../issues/issues.module';
import { SubjectsModule } from '../subjects/subjects.module';
import { EndpointPercentileHandler } from './handlers/api/endpoint-percentile.handler';
import { IssueCountHandler } from './handlers/common/issue-count.handler';
import { MetricHandlerFactory } from './handlers/metric-handler.factory';
import { PercentileHandler } from './handlers/api/percentile.handler';
import { ErrorCountHandler } from './handlers/bug/error-count.handler';
import { ErrorOccurrencesHandler } from './handlers/bug/error-occurrences.handler';
import { PageLoadStatHandler } from './handlers/frontend/page-load-stat.handler';
import { PagePercentileHandler } from './handlers/frontend/page-percentile.handler';
import { TenantPageHandler } from './handlers/frontend/tenant-page.handler';
import { NPlusOneOccurrencesHandler } from './handlers/n-plus-one/n-plus-one-occurrences.handler';
import { NPlusOneStatHandler } from './handlers/n-plus-one/n-plus-one-stat.handler';
import { MetricResultsRepository } from './metric-results.repository';
import { MetricsController } from './metrics.controller';
import { MetricsRepository } from './metrics.repository';
import { MetricsService } from './metrics.service';

@Module({
  imports: [IssuesModule, SubjectsModule, DimensionsModule],
  controllers: [MetricsController],
  providers: [
    MetricsService,
    MetricsRepository,
    MetricResultsRepository,
    PercentileHandler,
    IssueCountHandler,
    EndpointPercentileHandler,
    ErrorCountHandler,
    ErrorOccurrencesHandler,
    PageLoadStatHandler,
    PagePercentileHandler,
    NPlusOneStatHandler,
    NPlusOneOccurrencesHandler,
    TenantPageHandler,
    MetricHandlerFactory,
  ],
  exports: [MetricsService],
})
export class MetricsModule {}
