# Dimensions

## Model

| Term | Meaning |
| --- | --- |
| **Fact** | An issue or a metric result: one finding or one measure, in one analysis |
| **Subject** | What facts are grouped and acted on by: status, Jira links, conditions, trend lines |
| **Dimension** | One id seen in the logs, saved once: `type` + `value` (e.g. `tid` / `33c1…`), an optional `alias`, first / last seen |
| **Dimension type** | Kind of id: `tid` (tenant), `aid` (account) — `DimensionType` in `@tomato/constants` |
| **Dimension value** (of a fact) | A dimension linked to a fact with `count` (its log lines) and, for a metric result, `measure` (the metric over those lines) |
| **Alias** | Name shown instead of the id, everywhere (titles, filters, copies, exports); without alias `<type>:<value>` |
| **Breakdown** | The dimension values of a metric result with their `measure`, e.g. P95 per tenant |
| **Composite subject** | Subject of type `COMPOSITE` made of ordered parts (other subjects), e.g. a page × a tenant |
| **Dimension subject** | Subject of type `DIMENSION` pointing to a dimension (`subjects.dimension_id`), only as a part of a composite subject |
| **Subject token** | `[subject:<uuid>]`, how a composite subject refers to a part in its description; never shown |

## Storage

| Table | Holds |
| --- | --- |
| `dimensions` | one row per `type` + `value` (unique): `alias`, `first_seen_at`, `last_seen_at` |
| `issue_dimensions` | `issue_id`, `dimension_id`, `count` |
| `metric_result_dimensions` | `metric_result_id`, `dimension_id`, `count`, `measure` |
| `subjects.dimension_id` | the dimension of a `DIMENSION` subject |

Join rows are deleted with their fact; a dimension can't be deleted while used. Saving an analysis creates the
dimensions it sees and moves their `last_seen_at` (`DimensionsService.link`).

## Only opaque ids

A log line carries its ids in an optional `dimensions` object, e.g. `"dimensions": {"tid": "33c1…", "aid": "de6a…"}`
(see the formats in [docs](.)). A value is kept only when:

1. its type is a `DimensionType`, and
2. it matches `DIMENSION_VALUE_PATTERN`: a uuid or a numeric id.

Anything else (emails, IPs, names, urls, other keys such as `sessionId`) is dropped by the converters
(`extractDimensions`) and when reading a file (`dimensionValues`).

## How a fact gets its dimensions

`dimensionValues({ source, groupBy, where, measure })` in `apps/api/src/modules/files/log-dimensions.ts` reads the
`dimensions` column of a log reader and returns the values of each fact (one per `groupBy` value, or one for the whole
file):

- `count`: the log lines of the fact with this id (for a rule, the lines the rule counts, e.g. the 5xx requests of
  `ROUTE_ERROR_RATE`);
- `measure`: the metric aggregate over those lines (e.g. their P95), only with at least `MIN_BREAKDOWN_LINES` (20) lines;
- at most `MAX_DIMENSION_VALUES` (20) values per type, most frequent first.

Issue-count metrics have none.

## Filters

`dimension=<dimension id>` (repeatable; a fact must have every dimension) on:

- `GET /rest/analyses/:id/issues`
- `GET /rest/analyses/:id/metrics`

Filter options (the dimensions of the analysis, counts summed, 100 per type): `GET /rest/analyses/:id/issues/dimensions`,
and `dimensions` of `GET /rest/analyses/:id/metrics/filters`.

The web lists don't show dimensions: they offer one select per type (`All tenants`, `All accounts`), each value as its
alias or a short id. The issue page shows them grouped by type (`DimensionChips`), a value linking to the issues
filtered by it.

## Dimensions menu

`Dimensions` (`/dimensions`, permission `manager:dimension`): every dimension seen, filterable by type, sortable by
type, value, alias and last seen; a dimension page sets or clears its alias (`PATCH /rest/dimensions/:id`). Facts and
subjects carry the alias from the API, so no page loads the dimensions to show names.

## Composite subjects

A fact measured on several subjects at once still has one subject: a `COMPOSITE` one.

- Its parts are stored in `subject_parts` (`subject_uuid`, `position`, `part_uuid`), and saved as subjects of their own.
- Its description is the subject token of each part joined with ` · `, so its uuid only depends on its parts.
  `expandSubject` (web) replaces the tokens by the parts' texts, a dimension part by its alias.
- Metric `include` / `exclude` and the results subject filter match a composite subject by any of its parts.

## Page on tenant

When a page must be measured **and acted on** per tenant (conditions, gate, trend, history), the metric gets one
result per page × tenant, its subject a composite of the page and the tenant (dimension subject), shown
`[page-load][route] /agenda · Acme`.

| Metric | Unit | Loads read |
| --- | --- | --- |
| `TENANT_PAGE_FROM_ROUTE_P95` | ms | from another route |
| `TENANT_PAGE_RELOAD_P95` | ms | reloads and first loads |
| `TENANT_PAGE_VISIBLE_P95` | ms | all |
| `TENANT_PAGE_LONG_FRAME_P95` | ms | all |
| `TENANT_PAGE_REQUEST_COUNT_P95` | count | all |
| `TENANT_PAGE_LOAD_COUNT` | count | all |
| `TENANT_PAGE_ABORTED_RATE` | % | all |
| `TENANT_PAGE_P50`, `TENANT_PAGE_P90`, `TENANT_PAGE_P95` | ms | all, aborted loads left out |
| `TENANT_PAGE_P95_RATIO` | % | all: P95 load duration against the P95 of the same page on every load (100 % = like every tenant) |
| `TENANT_PAGE_SLOW_RATE` | % | all: loads over 5 s (`SLOW_LOAD_MS`), aborted loads left out |
| `TENANT_PAGE_ACCOUNT_COUNT` | count | all: distinct valid `aid` |

- Only loads with a valid `tid` and a page; a page × tenant needs `MIN_BREAKDOWN_LINES` (20) loads, except for
  `TENANT_PAGE_LOAD_COUNT` and `TENANT_PAGE_ACCOUNT_COUNT`.
- A metric can compare with the page on every load (`pageAggregate`, read as `page_value`), e.g. `TENANT_PAGE_P95_RATIO`.
- The 50 highest values are kept per metric (`MAX_TENANT_PAGE_SUBJECTS`).
