import { RuleType } from '@tomato/constants';
import type { RuleView } from '@tomato/types';
import type { ComponentType, ReactElement } from 'react';
import type { RuleConfigProps } from '../../rules.types';
import { ErrorRateRuleConfig } from './error-rate-rule-config';
import { LatencyRuleConfig } from './latency-rule-config';
import { RouteErrorRateRuleConfig } from './route-error-rate-rule-config';
import { LargeResponseRateRuleConfig } from './large-response-rate-rule-config';
import { LargeResponseRuleConfig } from './large-response-rule-config';
import { SlowApiRuleConfig } from './slow-api-rule-config';
import { SlowRequestRateRuleConfig } from './slow-request-rate-rule-config';
import { SlowRouteRuleConfig } from './slow-route-rule-config';
import { CriticalErrorRuleConfig } from './critical-error-rule-config';
import { FrequentErrorRuleConfig } from './frequent-error-rule-config';
import { ErrorEndpointRuleConfig } from './error-endpoint-rule-config';
import { PAGE_RULE_CONFIG } from '../../rules.constants';
import { PageRuleConfig } from './page-rule-config';
import { NPlusOneQueryRuleConfig } from './n-plus-one-query-rule-config';
import { HeavyNPlusOneRuleConfig } from './heavy-n-plus-one-rule-config';
import { NPlusOneEndpointRuleConfig } from './n-plus-one-endpoint-rule-config';

const RULE_CONFIG_BY_TYPE: Partial<Record<RuleType, ComponentType<RuleConfigProps>>> = {
  [RuleType.P50_FAILURE]: LatencyRuleConfig,
  [RuleType.P90_FAILURE]: LatencyRuleConfig,
  [RuleType.P95_FAILURE]: LatencyRuleConfig,
  [RuleType.P99_FAILURE]: LatencyRuleConfig,
  [RuleType.AVG_LATENCY]: LatencyRuleConfig,
  [RuleType.MAX_LATENCY]: LatencyRuleConfig,
  [RuleType.SLOW_REQUEST_RATE]: SlowRequestRateRuleConfig,
  [RuleType.ERROR_RATE]: ErrorRateRuleConfig,
  [RuleType.CLIENT_ERROR_RATE]: ErrorRateRuleConfig,
  [RuleType.SLOW_ROUTE]: SlowRouteRuleConfig,
  [RuleType.ROUTE_ERROR_RATE]: RouteErrorRateRuleConfig,
  [RuleType.SLOW_API]: SlowApiRuleConfig,
  [RuleType.LARGE_RESPONSE]: LargeResponseRuleConfig,
  [RuleType.LARGE_RESPONSE_RATE]: LargeResponseRateRuleConfig,
  [RuleType.CRITICAL_ERROR]: CriticalErrorRuleConfig,
  [RuleType.FREQUENT_ERROR]: FrequentErrorRuleConfig,
  [RuleType.ERROR_ENDPOINT]: ErrorEndpointRuleConfig,
  [RuleType.N_PLUS_ONE_QUERY]: NPlusOneQueryRuleConfig,
  [RuleType.HEAVY_N_PLUS_ONE]: HeavyNPlusOneRuleConfig,
  [RuleType.N_PLUS_ONE_ENDPOINT]: NPlusOneEndpointRuleConfig,
  ...Object.fromEntries(Object.keys(PAGE_RULE_CONFIG).map((type) => [type, PageRuleConfig])),
};

export function createRuleConfig(rule: RuleView): ReactElement | null {
  const RuleTypeConfig = RULE_CONFIG_BY_TYPE[rule.type];
  return RuleTypeConfig ? <RuleTypeConfig rule={rule} /> : null;
}
