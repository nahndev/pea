import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { AnalysisSchema, MetricConditionOperator, MetricType, MetricUnit, Permission, RuleType, Severity } from '@tomato/constants';
import { hashPassword } from '../src/common/crypto/password';
import { PrismaClient } from '../src/generated/client';
import { DEFAULT_SUBJECT } from '../src/modules/subjects/subject';

const RULES = [
  { schema: AnalysisSchema.API, type: RuleType.P90_FAILURE, description: 'P90 failure', severity: Severity.HIGH, config: { thresholdMs: 1000 } },
  { schema: AnalysisSchema.API, type: RuleType.P95_FAILURE, description: 'P95 failure', severity: Severity.HIGH, config: { thresholdMs: 2000 } },
  { schema: AnalysisSchema.API, type: RuleType.P50_FAILURE, description: 'P50 failure', severity: Severity.MEDIUM, config: { thresholdMs: 500 } },
  { schema: AnalysisSchema.API, type: RuleType.P99_FAILURE, description: 'P99 failure', severity: Severity.HIGH, config: { thresholdMs: 3000 } },
  { schema: AnalysisSchema.API, type: RuleType.AVG_LATENCY, description: 'Average latency', severity: Severity.MEDIUM, config: { thresholdMs: 400 } },
  { schema: AnalysisSchema.API, type: RuleType.MAX_LATENCY, description: 'Max latency', severity: Severity.LOW, config: { thresholdMs: 3000 } },
  { schema: AnalysisSchema.API, type: RuleType.SLOW_REQUEST_RATE, description: 'Slow request rate', severity: Severity.MEDIUM, config: { thresholdMs: 1000, maxPercent: 5 } },
  { schema: AnalysisSchema.API, type: RuleType.ERROR_RATE, description: '5xx error rate', severity: Severity.BLOCKER, config: { maxPercent: 1 } },
  { schema: AnalysisSchema.API, type: RuleType.CLIENT_ERROR_RATE, description: '4xx error rate', severity: Severity.LOW, config: { maxPercent: 5 } },
  { schema: AnalysisSchema.API, type: RuleType.SLOW_ROUTE, description: 'Slow route', severity: Severity.MEDIUM, config: { thresholdMs: 1500, minRequests: 10 } },
  { schema: AnalysisSchema.API, type: RuleType.SLOW_API, description: 'Slow API', severity: Severity.LOW, config: { thresholdMs: 2000 } },
  { schema: AnalysisSchema.API, type: RuleType.ROUTE_ERROR_RATE, description: 'Route 5xx error rate', severity: Severity.HIGH, config: { maxPercent: 5, minRequests: 10 } },
  { schema: AnalysisSchema.API, type: RuleType.LARGE_RESPONSE, description: 'Large response', severity: Severity.MEDIUM, config: { maxKb: 500 } },
  { schema: AnalysisSchema.API, type: RuleType.LARGE_RESPONSE_RATE, description: 'Large response rate', severity: Severity.LOW, config: { maxKb: 500, maxPercent: 1 } },
  { schema: AnalysisSchema.BUG, type: RuleType.CRITICAL_ERROR, description: 'Critical error', severity: Severity.HIGH, config: { minCount: 1 } },
  { schema: AnalysisSchema.BUG, type: RuleType.FREQUENT_ERROR, description: 'Frequent error', severity: Severity.MEDIUM, config: { minCount: 100 } },
  { schema: AnalysisSchema.BUG, type: RuleType.ERROR_ENDPOINT, description: 'Endpoint raising errors', severity: Severity.LOW, config: { minCount: 20 } },
  { schema: AnalysisSchema.FRONTEND, type: RuleType.P50_FAILURE, description: 'P50 page load failure', severity: Severity.MEDIUM, config: { thresholdMs: 3000 } },
  { schema: AnalysisSchema.FRONTEND, type: RuleType.P95_FAILURE, description: 'P95 page load failure', severity: Severity.HIGH, config: { thresholdMs: 10000 } },
  { schema: AnalysisSchema.FRONTEND, type: RuleType.SLOW_PAGE, description: 'Slow page', severity: Severity.MEDIUM, config: { thresholdMs: 5000, minLoads: 5 } },
  { schema: AnalysisSchema.FRONTEND, type: RuleType.SLOW_VISIBLE_PAGE, description: 'Slow first render', severity: Severity.MEDIUM, config: { thresholdMs: 2500, minLoads: 5 } },
  { schema: AnalysisSchema.FRONTEND, type: RuleType.LONG_FRAME_PAGE, description: 'Janky page', severity: Severity.LOW, config: { thresholdMs: 1000, minLoads: 5 } },
  { schema: AnalysisSchema.FRONTEND, type: RuleType.CHATTY_PAGE, description: 'Page with many requests', severity: Severity.LOW, config: { maxRequests: 50, minLoads: 5 } },
  { schema: AnalysisSchema.FRONTEND, type: RuleType.ABORTED_PAGE, description: 'Often aborted page', severity: Severity.LOW, config: { maxPercent: 30, minLoads: 5 } },
  { schema: AnalysisSchema.N_PLUS_ONE, type: RuleType.HEAVY_N_PLUS_ONE, description: 'Heavy N+1 query', severity: Severity.HIGH, config: { maxRepeats: 100 } },
  { schema: AnalysisSchema.N_PLUS_ONE, type: RuleType.N_PLUS_ONE_QUERY, description: 'Frequent N+1 query', severity: Severity.MEDIUM, config: { minCount: 10 } },
  { schema: AnalysisSchema.N_PLUS_ONE, type: RuleType.N_PLUS_ONE_ENDPOINT, description: 'Endpoint with N+1 queries', severity: Severity.LOW, config: { minCount: 20 } },
];

const METRICS = [
  { schema: AnalysisSchema.API, type: MetricType.P50, unit: MetricUnit.MILLISECOND, description: 'P50 duration' },
  { schema: AnalysisSchema.API, type: MetricType.P90, unit: MetricUnit.MILLISECOND, description: 'P90 duration' },
  { schema: AnalysisSchema.API, type: MetricType.P95, unit: MetricUnit.MILLISECOND, description: 'P95 duration' },
  { schema: AnalysisSchema.API, type: MetricType.ENDPOINT_P95, unit: MetricUnit.MILLISECOND, description: 'P95 duration per endpoint' },
  { schema: AnalysisSchema.API, type: MetricType.BLOCKER_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Blocker issues' },
  { schema: AnalysisSchema.API, type: MetricType.HIGH_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'High issues' },
  { schema: AnalysisSchema.API, type: MetricType.MEDIUM_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Medium issues' },
  { schema: AnalysisSchema.API, type: MetricType.LOW_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Low issues' },
  { schema: AnalysisSchema.API, type: MetricType.INFO_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Info issues' },
  { schema: AnalysisSchema.BUG, type: MetricType.ERROR_COUNT, unit: MetricUnit.COUNT, description: 'Errors' },
  { schema: AnalysisSchema.BUG, type: MetricType.CRITICAL_ERROR_COUNT, unit: MetricUnit.COUNT, description: 'Critical errors' },
  { schema: AnalysisSchema.BUG, type: MetricType.ERROR_GROUP_COUNT, unit: MetricUnit.COUNT, description: 'Distinct errors' },
  { schema: AnalysisSchema.BUG, type: MetricType.ERROR_OCCURRENCES, unit: MetricUnit.COUNT, description: 'Occurrences per error' },
  { schema: AnalysisSchema.BUG, type: MetricType.BLOCKER_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Blocker issues' },
  { schema: AnalysisSchema.BUG, type: MetricType.HIGH_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'High issues' },
  { schema: AnalysisSchema.BUG, type: MetricType.MEDIUM_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Medium issues' },
  { schema: AnalysisSchema.BUG, type: MetricType.LOW_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Low issues' },
  { schema: AnalysisSchema.BUG, type: MetricType.INFO_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Info issues' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.P50, unit: MetricUnit.MILLISECOND, description: 'P50 page load duration' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.P90, unit: MetricUnit.MILLISECOND, description: 'P90 page load duration' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.P95, unit: MetricUnit.MILLISECOND, description: 'P95 page load duration' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.FROM_ROUTE_P50, unit: MetricUnit.MILLISECOND, description: 'P50 page load duration from another route' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.FROM_ROUTE_P90, unit: MetricUnit.MILLISECOND, description: 'P90 page load duration from another route' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.FROM_ROUTE_P95, unit: MetricUnit.MILLISECOND, description: 'P95 page load duration from another route' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.PAGE_FROM_ROUTE_P95, unit: MetricUnit.MILLISECOND, description: 'P95 load duration per page from another route' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.PAGE_RELOAD_P95, unit: MetricUnit.MILLISECOND, description: 'P95 load duration per page on reload' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.TENANT_PAGE_FROM_ROUTE_P95, unit: MetricUnit.MILLISECOND, description: 'P95 load duration of a page on a tenant from another route' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.TENANT_PAGE_RELOAD_P95, unit: MetricUnit.MILLISECOND, description: 'P95 load duration of a page on a tenant on reload' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.TENANT_PAGE_VISIBLE_P95, unit: MetricUnit.MILLISECOND, description: 'P95 time to visible of a page on a tenant' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.TENANT_PAGE_LONG_FRAME_P95, unit: MetricUnit.MILLISECOND, description: 'P95 long frame time of a page on a tenant' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.TENANT_PAGE_REQUEST_COUNT_P95, unit: MetricUnit.COUNT, description: 'P95 requests per load of a page on a tenant' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.TENANT_PAGE_LOAD_COUNT, unit: MetricUnit.COUNT, description: 'Loads of a page on a tenant' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.TENANT_PAGE_ABORTED_RATE, unit: MetricUnit.PERCENT, description: 'Aborted loads of a page on a tenant' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.TENANT_PAGE_P50, unit: MetricUnit.MILLISECOND, description: 'P50 load duration of a page on a tenant' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.TENANT_PAGE_P90, unit: MetricUnit.MILLISECOND, description: 'P90 load duration of a page on a tenant' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.TENANT_PAGE_P95, unit: MetricUnit.MILLISECOND, description: 'P95 load duration of a page on a tenant' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.TENANT_PAGE_P95_RATIO, unit: MetricUnit.PERCENT, description: 'P95 load duration of a page on a tenant against the page on every tenant' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.TENANT_PAGE_SLOW_RATE, unit: MetricUnit.PERCENT, description: 'Loads of a page on a tenant over 5 s' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.TENANT_PAGE_ACCOUNT_COUNT, unit: MetricUnit.COUNT, description: 'Accounts loading a page on a tenant' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.VISIBLE_P95, unit: MetricUnit.MILLISECOND, description: 'P95 time to visible' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.LONG_FRAME_P95, unit: MetricUnit.MILLISECOND, description: 'P95 long frame time' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.REQUEST_COUNT_P95, unit: MetricUnit.COUNT, description: 'P95 requests per page load' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.PAGE_LOAD_COUNT, unit: MetricUnit.COUNT, description: 'Page loads' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.ABORTED_PAGE_LOAD_RATE, unit: MetricUnit.PERCENT, description: 'Aborted page loads' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.BLOCKER_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Blocker issues' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.HIGH_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'High issues' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.MEDIUM_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Medium issues' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.LOW_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Low issues' },
  { schema: AnalysisSchema.FRONTEND, type: MetricType.INFO_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Info issues' },
  { schema: AnalysisSchema.N_PLUS_ONE, type: MetricType.N_PLUS_ONE_COUNT, unit: MetricUnit.COUNT, description: 'N+1 queries detected' },
  { schema: AnalysisSchema.N_PLUS_ONE, type: MetricType.N_PLUS_ONE_QUERY_COUNT, unit: MetricUnit.COUNT, description: 'Distinct N+1 statements' },
  { schema: AnalysisSchema.N_PLUS_ONE, type: MetricType.N_PLUS_ONE_ENDPOINT_COUNT, unit: MetricUnit.COUNT, description: 'Endpoints with N+1 queries' },
  { schema: AnalysisSchema.N_PLUS_ONE, type: MetricType.REPEATED_QUERY_COUNT, unit: MetricUnit.COUNT, description: 'Repeated query runs' },
  { schema: AnalysisSchema.N_PLUS_ONE, type: MetricType.QUERY_REPEATS_P95, unit: MetricUnit.COUNT, description: 'P95 runs per N+1 query' },
  { schema: AnalysisSchema.N_PLUS_ONE, type: MetricType.MAX_QUERY_REPEATS, unit: MetricUnit.COUNT, description: 'Max runs of a statement in one request' },
  { schema: AnalysisSchema.N_PLUS_ONE, type: MetricType.QUERY_N_PLUS_ONE_COUNT, unit: MetricUnit.COUNT, description: 'N+1 detections per statement' },
  { schema: AnalysisSchema.N_PLUS_ONE, type: MetricType.ENDPOINT_N_PLUS_ONE_COUNT, unit: MetricUnit.COUNT, description: 'N+1 detections per endpoint' },
  { schema: AnalysisSchema.N_PLUS_ONE, type: MetricType.BLOCKER_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Blocker issues' },
  { schema: AnalysisSchema.N_PLUS_ONE, type: MetricType.HIGH_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'High issues' },
  { schema: AnalysisSchema.N_PLUS_ONE, type: MetricType.MEDIUM_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Medium issues' },
  { schema: AnalysisSchema.N_PLUS_ONE, type: MetricType.LOW_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Low issues' },
  { schema: AnalysisSchema.N_PLUS_ONE, type: MetricType.INFO_ISSUE_COUNT, unit: MetricUnit.COUNT, description: 'Info issues' },
];

const CONDITIONS = [
  { schema: AnalysisSchema.API, metricType: MetricType.P50, operator: MetricConditionOperator.GT, threshold: 500 },
  { schema: AnalysisSchema.API, metricType: MetricType.P90, operator: MetricConditionOperator.GT, threshold: 1000 },
  { schema: AnalysisSchema.API, metricType: MetricType.P95, operator: MetricConditionOperator.GT, threshold: 2000 },
  { schema: AnalysisSchema.API, metricType: MetricType.ENDPOINT_P95, operator: MetricConditionOperator.GT, threshold: 3000 },
  { schema: AnalysisSchema.API, metricType: MetricType.BLOCKER_ISSUE_COUNT, operator: MetricConditionOperator.GT, threshold: 0 },
  { schema: AnalysisSchema.API, metricType: MetricType.HIGH_ISSUE_COUNT, operator: MetricConditionOperator.GT, threshold: 0 },
  { schema: AnalysisSchema.BUG, metricType: MetricType.CRITICAL_ERROR_COUNT, operator: MetricConditionOperator.GT, threshold: 0 },
  { schema: AnalysisSchema.BUG, metricType: MetricType.BLOCKER_ISSUE_COUNT, operator: MetricConditionOperator.GT, threshold: 0 },
  { schema: AnalysisSchema.FRONTEND, metricType: MetricType.P95, operator: MetricConditionOperator.GT, threshold: 10000 },
  { schema: AnalysisSchema.FRONTEND, metricType: MetricType.PAGE_FROM_ROUTE_P95, operator: MetricConditionOperator.GT, threshold: 10000 },
  { schema: AnalysisSchema.FRONTEND, metricType: MetricType.PAGE_RELOAD_P95, operator: MetricConditionOperator.GT, threshold: 10000 },
  { schema: AnalysisSchema.FRONTEND, metricType: MetricType.BLOCKER_ISSUE_COUNT, operator: MetricConditionOperator.GT, threshold: 0 },
  { schema: AnalysisSchema.FRONTEND, metricType: MetricType.HIGH_ISSUE_COUNT, operator: MetricConditionOperator.GT, threshold: 0 },
  { schema: AnalysisSchema.N_PLUS_ONE, metricType: MetricType.BLOCKER_ISSUE_COUNT, operator: MetricConditionOperator.GT, threshold: 0 },
  { schema: AnalysisSchema.N_PLUS_ONE, metricType: MetricType.HIGH_ISSUE_COUNT, operator: MetricConditionOperator.GT, threshold: 0 },
];

/** Default Chart settings, applied to metrics never configured */
const DEFAULT_CARD_METRIC_TYPES: string[] = [
  MetricType.P50,
  MetricType.P90,
  MetricType.P95,
  MetricType.N_PLUS_ONE_COUNT,
  MetricType.N_PLUS_ONE_QUERY_COUNT,
  MetricType.MAX_QUERY_REPEATS,
];
const DEFAULT_TREND_METRIC_TYPES: string[] = [
  MetricType.P50,
  MetricType.P90,
  MetricType.P95,
  MetricType.ERROR_COUNT,
  MetricType.CRITICAL_ERROR_COUNT,
  MetricType.ERROR_GROUP_COUNT,
  MetricType.N_PLUS_ONE_QUERY_COUNT,
  MetricType.N_PLUS_ONE_ENDPOINT_COUNT,
];

/** Replaced metric types, deleted with their results and conditions */
const OBSOLETE_METRICS = ['PAGE_P95', 'TENANT_P50', 'TENANT_P90', 'TENANT_P95'].map((type) => ({
  schema: AnalysisSchema.FRONTEND,
  type,
}));

/** Replaced subject types (tenants are `IDENTITY` subjects now): their results, the composites using them and themselves are deleted */
const OBSOLETE_SUBJECT_TYPES = ['CONTEXT', 'DIMENSION'];
const UNUSED_SUBJECT = { results: { none: {} }, issues: { none: {} }, issueSubjects: { none: {} }, composites: { none: {} } };

/** Always granted every permission */
const ADMIN_GROUP_NAME = 'Administrators';
const ADMIN = { name: 'Administrator', username: 'admin' };
const DEFAULT_ADMIN_PASSWORD = 'admin';

async function main() {
  const prismaClient = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });

  try {
    await prismaClient.subject.upsert({ where: { uuid: DEFAULT_SUBJECT.uuid }, create: DEFAULT_SUBJECT, update: {} });

    for (const rule of RULES) {
      const { schema, type, description, config } = rule;
      const existing = await prismaClient.rule.findFirst({ where: { schema, type, description }, select: { id: true } });
      if (existing) await prismaClient.rule.update({ where: { id: existing.id }, data: { config } });
      else await prismaClient.rule.create({ data: rule });
    }

    await prismaClient.metric.deleteMany({ where: { OR: OBSOLETE_METRICS } });
    const obsolete = { OR: [{ type: { in: OBSOLETE_SUBJECT_TYPES } }, { parts: { some: { part: { type: { in: OBSOLETE_SUBJECT_TYPES } } } } }] };
    await prismaClient.metricResult.deleteMany({ where: { subject: obsolete } });
    await prismaClient.subject.deleteMany({ where: { ...UNUSED_SUBJECT, parts: { some: { part: { type: { in: OBSOLETE_SUBJECT_TYPES } } } } } });
    await prismaClient.subject.deleteMany({ where: { ...UNUSED_SUBJECT, type: { in: OBSOLETE_SUBJECT_TYPES } } });

    for (const metric of METRICS) {
      const existing = await prismaClient.metric.findFirst({ where: { schema: metric.schema, type: metric.type }, select: { id: true } });
      if (existing) await prismaClient.metric.update({ where: { id: existing.id }, data: { unit: metric.unit } });
      else await prismaClient.metric.create({ data: metric });
    }

    await prismaClient.metric.updateMany({ where: { isCard: null, type: { in: DEFAULT_CARD_METRIC_TYPES } }, data: { isCard: true } });
    await prismaClient.metric.updateMany({ where: { isCard: null }, data: { isCard: false } });
    await prismaClient.metric.updateMany({ where: { isTrend: null, type: { in: DEFAULT_TREND_METRIC_TYPES } }, data: { isTrend: true } });
    await prismaClient.metric.updateMany({ where: { isTrend: null }, data: { isTrend: false } });

    for (const { schema, metricType, operator, threshold } of CONDITIONS) {
      const metric = await prismaClient.metric.findFirstOrThrow({ where: { schema, type: metricType }, select: { id: true } });
      const existing = await prismaClient.metricCondition.findFirst({ where: { metricId: metric.id }, select: { id: true } });
      if (existing) await prismaClient.metricCondition.update({ where: { id: existing.id }, data: { operator, threshold } });
      else await prismaClient.metricCondition.create({ data: { metricId: metric.id, operator, threshold } });
    }

    const permissions = Object.values(Permission);
    const adminGroup = await prismaClient.group.upsert({
      where: { name: ADMIN_GROUP_NAME },
      create: { name: ADMIN_GROUP_NAME, permissions },
      update: { permissions },
    });

    if (!(await prismaClient.user.count())) {
      const password = process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD;
      await prismaClient.user.create({ data: { ...ADMIN, passwordHash: await hashPassword(password), groupId: adminGroup.id } });
    }
  } finally {
    await prismaClient.$disconnect();
  }
}

void main();
