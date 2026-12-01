# Dimensions and lookups

## Model

| Term | Meaning |
| --- | --- |
| **Fact** | An issue or a metric result: one finding or one measure, in one analysis |
| **Subject** | What facts are grouped and acted on by: status, Jira links, conditions, trend lines |
| **Dimension** | Post-processed data attached to a fact, for later analysis; never raw log data |
| **Dimension type** | Kind of id a dimension holds: `tid` (tenant), `aid` (account) — `DimensionType` in `@tomato/constants` |
| **Dimension value** | `{ type, value, count, measure? }`: one opaque id, the log lines of the fact with it, and (metric results only) the measure over those lines |
| **Breakdown** | The dimension values of a metric result with their `measure`, e.g. P95 per tenant |
| **Lookup** | `type` + `value` → `display`; the only place readable names come from |
| **Dimension token** | `[dimension:<type>:<value>]`, a dimension value written in text (copies, exports) |
| **Composite subject** | Subject of type `COMPOSITE` made of ordered parts (other subjects), e.g. a query × an endpoint |
| **Subject token** | `[subject:<uuid>]`, how a composite subject refers to a part in its description; never shown |
| **Dimension subject** | Subject of type `DIMENSION`: one dimension value (description `[dimension:<type>:<value>]`), only as a part of a composite subject |

Titles (Copy as title, Jira summary, trend labels) only use the subject: dimensions change between analyses and hold
many values. A breakdown value is titled `<metric> · <subject> · [dimension:<type>:<value>]`, e.g. `P95 duration · Acme`.

## Only opaque ids

A log line carries its ids in an optional `dimensions` object, e.g. `"dimensions": {"tid": "33c1…", "aid": "de6a…"}`
(see the formats in [docs](.)). A value is kept only when:

1. its type is a `DimensionType`, and
2. it matches `DIMENSION_VALUE_PATTERN`: a uuid or a numeric id.

Anything else (emails, IPs, names, urls, other keys such as `sessionId`) is dropped, by the converters
(`extractDimensions`) and again when reading a file (`dimensionValues`) and stored values (`parseDimensions`).

## How a fact gets its dimensions

`dimensionValues({ source, groupBy, where, measure })` in `apps/api/src/modules/files/log-dimensions.ts` reads the
`dimensions` column of a log reader and returns the values of each fact (one per `groupBy` value, or one for the whole
file):

- `count`: the log lines of the fact with this id (for a rule, the lines the rule counts, e.g. the 5xx requests of
  `ROUTE_ERROR_RATE`);
- `measure`: the metric aggregate over those lines (e.g. their P95), only with at least `MIN_BREAKDOWN_LINES` (20) lines;
- at most `MAX_DIMENSION_VALUES` (20) values per type, most frequent first.

Every rule and metric handler stores them in `issues.dimensions` / `metric_results.dimensions` (`JSONB`, GIN index).
Issue-count metrics have none.

## Filters

`dimension=<type>:<value>` (repeatable; a fact must have every value) on:

- `GET /rest/analyses/:id/issues`
- `GET /rest/analyses/:id/metrics`

Filter options (the values found in the analysis, counts summed, 100 per type): `GET /rest/analyses/:id/issues/dimensions`,
and `dimensions` of `GET /rest/analyses/:id/metrics/filters`.

The web lists don't show dimensions: they offer one select per type (`All tenants`, `All accounts`), each value as its
lookup display or a short id. The issue page shows them grouped by type (`DimensionChips`), a value linking to the
issues filtered by it.

## Lookup data

Menu `Lookup data` (`/lookups`, permission `manager:lookup`): one display per `type` + `value`, e.g. `tid` /
`33c1bde5-…` → `Acme`. `GET /rest/lookups` is also open to `repo:view`, so every page can resolve displays.

`LookupText` / `useLookupText` (`@/modules/lookups`) show a dimension token as its display, raw without a lookup or
without access. Copies and exports keep the raw token: `[dimension:tid:<id>]×12`.

## Composite subjects

A fact measured on several subjects at once still has one subject: a `COMPOSITE` one.

- Its parts are stored in `subject_parts` (`subject_uuid`, `position`, `part_uuid`), and saved as subjects of their own.
- Its description is the subject token of each part, in order, so its uuid only depends on its parts; its name and
  qualifier join the parts' ones with ` · `. `expandSubject` (web) replaces the tokens by the parts' descriptions.
- Metric `include` / `exclude` and the results subject filter match a composite subject by any of its parts.

## Page on tenant

A dimension is for analysis; when a page must be measured **and acted on** per tenant (conditions, gate, trend,
history), the metric gets one result per page × tenant, its subject a composite of the page and the tenant
(dimension subject): `[page-load][route] /agenda · [dimension:tid:33c1…]`, shown `[page-load][route] /agenda · Acme`.

| Metric | Unit | Loads read |
| --- | --- | --- |
| `TENANT_PAGE_FROM_ROUTE_P95` | ms | from another route |
| `TENANT_PAGE_RELOAD_P95` | ms | reloads and first loads |
| `TENANT_PAGE_VISIBLE_P95` | ms | all |
| `TENANT_PAGE_LONG_FRAME_P95` | ms | all |
| `TENANT_PAGE_REQUEST_COUNT_P95` | count | all |
| `TENANT_PAGE_LOAD_COUNT` | count | all |
| `TENANT_PAGE_ABORTED_RATE` | % | all |

- Only loads with a valid `tid` and a page; a page × tenant needs `MIN_BREAKDOWN_LINES` (20) loads, except for
  `TENANT_PAGE_LOAD_COUNT`.
- The 50 highest values are kept per metric (`MAX_TENANT_PAGE_SUBJECTS`).
- Titles are `<metric> · <page> · <tenant>`; filtering the results by the tenant (or the page) part keeps all its
  pages (or tenants).
