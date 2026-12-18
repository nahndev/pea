import { Module } from '@nestjs/common';
import { LatencyHandler } from './handlers/api/latency.handler';
import { RateHandler } from './handlers/api/rate.handler';
import { RouteErrorRateHandler } from './handlers/api/route-error-rate.handler';
import { RuleHandlerFactory } from './handlers/rule-handler.factory';
import { LargeResponseHandler } from './handlers/api/large-response.handler';
import { SlowApiHandler } from './handlers/api/slow-api.handler';
import { SlowRouteHandler } from './handlers/api/slow-route.handler';
import { ErrorGroupHandler } from './handlers/bug/error-group.handler';
import { ErrorEndpointHandler } from './handlers/bug/error-endpoint.handler';
import { PageRuleHandler } from './handlers/frontend/page-rule.handler';
import { NPlusOneEndpointHandler } from './handlers/n-plus-one/n-plus-one-endpoint.handler';
import { RepeatedQueryHandler } from './handlers/n-plus-one/repeated-query.handler';
import { RulesController } from './rules.controller';
import { RulesRepository } from './rules.repository';
import { RulesService } from './rules.service';

@Module({
  controllers: [RulesController],
  providers: [
    RulesService,
    RulesRepository,
    LatencyHandler,
    RateHandler,
    SlowRouteHandler,
    SlowApiHandler,
    LargeResponseHandler,
    RouteErrorRateHandler,
    ErrorGroupHandler,
    ErrorEndpointHandler,
    PageRuleHandler,
    RepeatedQueryHandler,
    NPlusOneEndpointHandler,
    RuleHandlerFactory,
  ],
  exports: [RulesService, RuleHandlerFactory],
})
export class RulesModule {}
