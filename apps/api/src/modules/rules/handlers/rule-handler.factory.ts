import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { ErrorCode, RuleType } from '@tomato/constants';
import { LatencyHandler } from './api/latency.handler';
import { RateHandler } from './api/rate.handler';
import { RouteErrorRateHandler } from './api/route-error-rate.handler';
import type { RuleHandler } from './rule-handler.types';
import { LargeResponseHandler } from './api/large-response.handler';
import { SlowApiHandler } from './api/slow-api.handler';
import { SlowRouteHandler } from './api/slow-route.handler';
import { ErrorGroupHandler } from './bug/error-group.handler';
import { ErrorEndpointHandler } from './bug/error-endpoint.handler';
import { PageRuleHandler } from './frontend/page-rule.handler';
import { NPlusOneEndpointHandler } from './n-plus-one/n-plus-one-endpoint.handler';
import { RepeatedQueryHandler } from './n-plus-one/repeated-query.handler';

@Injectable()
export class RuleHandlerFactory {
  private readonly handlers: ReadonlyMap<string, RuleHandler>;

  constructor(
    latencyHandler: LatencyHandler,
    rateHandler: RateHandler,
    slowRouteHandler: SlowRouteHandler,
    routeErrorRateHandler: RouteErrorRateHandler,
    slowApiHandler: SlowApiHandler,
    largeResponseHandler: LargeResponseHandler,
    errorGroupHandler: ErrorGroupHandler,
    errorEndpointHandler: ErrorEndpointHandler,
    pageRuleHandler: PageRuleHandler,
    repeatedQueryHandler: RepeatedQueryHandler,
    nPlusOneEndpointHandler: NPlusOneEndpointHandler,
  ) {
    this.handlers = new Map<string, RuleHandler>([
      [RuleType.P50_FAILURE, latencyHandler],
      [RuleType.P90_FAILURE, latencyHandler],
      [RuleType.P95_FAILURE, latencyHandler],
      [RuleType.P99_FAILURE, latencyHandler],
      [RuleType.AVG_LATENCY, latencyHandler],
      [RuleType.MAX_LATENCY, latencyHandler],
      [RuleType.SLOW_REQUEST_RATE, rateHandler],
      [RuleType.ERROR_RATE, rateHandler],
      [RuleType.CLIENT_ERROR_RATE, rateHandler],
      [RuleType.SLOW_ROUTE, slowRouteHandler],
      [RuleType.SLOW_API, slowApiHandler],
      [RuleType.ROUTE_ERROR_RATE, routeErrorRateHandler],
      [RuleType.LARGE_RESPONSE, largeResponseHandler],
      [RuleType.LARGE_RESPONSE_RATE, rateHandler],
      [RuleType.CRITICAL_ERROR, errorGroupHandler],
      [RuleType.FREQUENT_ERROR, errorGroupHandler],
      [RuleType.ERROR_ENDPOINT, errorEndpointHandler],
      [RuleType.SLOW_PAGE, pageRuleHandler],
      [RuleType.SLOW_VISIBLE_PAGE, pageRuleHandler],
      [RuleType.LONG_FRAME_PAGE, pageRuleHandler],
      [RuleType.CHATTY_PAGE, pageRuleHandler],
      [RuleType.ABORTED_PAGE, pageRuleHandler],
      [RuleType.N_PLUS_ONE_QUERY, repeatedQueryHandler],
      [RuleType.HEAVY_N_PLUS_ONE, repeatedQueryHandler],
      [RuleType.N_PLUS_ONE_ENDPOINT, nPlusOneEndpointHandler],
    ]);
  }

  supports(type: string): boolean {
    return this.handlers.has(type);
  }

  create(type: string): RuleHandler {
    const handler = this.handlers.get(type);
    if (!handler) throw new UnprocessableEntityException({ code: ErrorCode.RULE_TYPE_UNSUPPORTED });
    return handler;
  }
}
