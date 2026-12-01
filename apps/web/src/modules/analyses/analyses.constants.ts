import { AnalysisResultStatus, AnalysisSchema, MetricEvaluationStatus } from '@tomato/constants';
import type { StatusStyle } from '@/shared/components/status-badge';

export const RESULT_STATUS_STYLE: Record<AnalysisResultStatus, StatusStyle> = {
  [AnalysisResultStatus.RUNNING]: { label: 'Running', intent: 'info' },
  [AnalysisResultStatus.COMPLETED]: { label: 'Completed', intent: 'success' },
  [AnalysisResultStatus.FAILED]: { label: 'Failed', intent: 'danger' },
};

export const GATE_STATUS_STYLE: Record<MetricEvaluationStatus, StatusStyle> = {
  [MetricEvaluationStatus.PASSED]: { label: 'Passed', intent: 'success' },
  [MetricEvaluationStatus.FAILED]: { label: 'Failed', intent: 'danger' },
};

export const API_METRIC_FILE_FIELD = {
  name: 'api_metric',
  label: 'API metric log',
  hint: 'NDJSON, one request per line: {"method","route","status","ms"}. Used for metrics and issues.',
} as const;

export const BUG_LOG_FILE_FIELD = {
  name: 'bug_log',
  label: 'Bug log',
  hint: 'NDJSON, one error per line: {"@timestamp","log.level","message","error.type","error.message","error.stack_trace","http.response.status_code"…}. Used for metrics and issues.',
} as const;

export const FRONTEND_METRIC_FILE_FIELD = {
  name: 'frontend_metric',
  label: 'Frontend metric log',
  hint: 'NDJSON, one page load per line: {"@timestamp","route","status","duration","visibleDuration","requestCount","longFrameDuration"…}. Used for metrics and issues.',
} as const;

export const N_PLUS_ONE_LOG_FILE_FIELD = {
  name: 'n_plus_one_log',
  label: 'N+1 query log',
  hint: 'NDJSON, one statement repeated in one request per line: {"@timestamp","http.request.method","url.path","db.query.text","db.query.count"}. Used for metrics and issues.',
} as const;

export const LOG_FILE_FIELD_BY_SCHEMA = {
  [AnalysisSchema.API]: API_METRIC_FILE_FIELD,
  [AnalysisSchema.QUERY]: API_METRIC_FILE_FIELD,
  [AnalysisSchema.BUG]: BUG_LOG_FILE_FIELD,
  [AnalysisSchema.FRONTEND]: FRONTEND_METRIC_FILE_FIELD,
  [AnalysisSchema.N_PLUS_ONE]: N_PLUS_ONE_LOG_FILE_FIELD,
} as const;

export const POLL_INTERVAL_MS = 2000;
export const POLL_TIMEOUT_MS = 5 * 60 * 1000;
