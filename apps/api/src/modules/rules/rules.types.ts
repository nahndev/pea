export interface RuleConfig {
  thresholdMs?: number;
  maxPercent?: number;
  minRequests?: number;
  minCount?: number;
  minLoads?: number;
  maxRequests?: number;
  maxRepeats?: number;
  maxKb?: number;
}

export interface LatencyStat {
  label: string;
  sql: (column: string) => string;
}

export interface RateDefinition {
  label: (config: RuleConfig) => string;
  condition: (config: RuleConfig) => string | null;
}

/** A bug_log rule evaluated per error group over the events matching `condition` */
export interface ErrorGroupRule {
  condition: string;
  describe: (count: number) => string;
}

/** An n_plus_one_log rule evaluated per statement: an issue when the aggregate `value` reaches the config field `limit` */
export interface RepeatedQueryRule {
  value: string;
  limit: keyof RuleConfig;
  /** `value` must be strictly above the limit, else at least the limit */
  isStrict: boolean;
  describe: (row: RepeatedQueryRow, limit: number) => string;
}

export interface RepeatedQueryRow {
  detections: number;
  maxRepeats: number;
  endpoints: number;
  worstEndpoint: string | null;
}

/** A frontend_metric rule evaluated per page: an issue when `value` is above the config field `limit` */
export interface PageRule {
  value: string;
  limit: keyof RuleConfig;
  describe: (value: number, limit: number) => string;
}
