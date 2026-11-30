import { UnprocessableEntityException } from '@nestjs/common';
import { ErrorCode, RuleType } from '@tomato/constants';
import { LatencyHandler } from './api/latency.handler';
import { RateHandler } from './api/rate.handler';
import { RouteErrorRateHandler } from './api/route-error-rate.handler';
import { RuleHandlerFactory } from './rule-handler.factory';
import { SlowApiHandler } from './api/slow-api.handler';
import { SlowRouteHandler } from './api/slow-route.handler';
import { ErrorGroupHandler } from './bug/error-group.handler';
import { ErrorEndpointHandler } from './bug/error-endpoint.handler';
import { PageRuleHandler } from './frontend/page-rule.handler';

describe('RuleHandlerFactory', () => {
  const latencyHandler = {} as LatencyHandler;
  const rateHandler = {} as RateHandler;
  const slowRouteHandler = {} as SlowRouteHandler;
  const routeErrorRateHandler = {} as RouteErrorRateHandler;
  const slowApiHandler = {} as SlowApiHandler;
  const errorGroupHandler = {} as ErrorGroupHandler;
  const errorEndpointHandler = {} as ErrorEndpointHandler;
  const pageRuleHandler = {} as PageRuleHandler;
  const ruleHandlerFactory = new RuleHandlerFactory(
    latencyHandler,
    rateHandler,
    slowRouteHandler,
    routeErrorRateHandler,
    slowApiHandler,
    errorGroupHandler,
    errorEndpointHandler,
    pageRuleHandler,
  );

  it.each([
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
    [RuleType.CRITICAL_ERROR, errorGroupHandler],
    [RuleType.FREQUENT_ERROR, errorGroupHandler],
    [RuleType.ERROR_ENDPOINT, errorEndpointHandler],
    [RuleType.SLOW_PAGE, pageRuleHandler],
    [RuleType.SLOW_VISIBLE_PAGE, pageRuleHandler],
    [RuleType.LONG_FRAME_PAGE, pageRuleHandler],
    [RuleType.CHATTY_PAGE, pageRuleHandler],
    [RuleType.ABORTED_PAGE, pageRuleHandler],
  ])('returns the handler of %s', (type, handler) => {
    expect(ruleHandlerFactory.create(type)).toBe(handler);
  });

  it('supports every rule type', () => {
    for (const type of Object.values(RuleType)) expect(ruleHandlerFactory.supports(type)).toBe(true);
  });

  it('throws RULE_TYPE_UNSUPPORTED when no handler exists', () => {
    expect.assertions(1);
    try {
      ruleHandlerFactory.create('UNKNOWN');
    } catch (error) {
      expect((error as UnprocessableEntityException).getResponse()).toEqual({
        code: ErrorCode.RULE_TYPE_UNSUPPORTED,
      });
    }
  });
});
