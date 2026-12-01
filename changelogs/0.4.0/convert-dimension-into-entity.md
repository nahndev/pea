# Convert dimension into entity

## Currently

- A dimension value is not stored as a row anywhere: it lives as a copy inside every fact that carries it (see [dimensions.md](../../docs/dimensions.md)):
  - `issues.dimensions` and `metric_results.dimensions` ([schema.prisma](../../apps/api/prisma/schema.prisma)): `JSONB` arrays of `{ type, value, count, measure? }`, GIN index (`jsonb_path_ops`), filtered with `dimensions @> '[{"type":"tid","value":"…"}]'` (`dimensionsWhere` / `dimensionsSql` in [dimensions.ts](../../apps/api/src/common/dimensions/dimensions.ts)).
  - The same id is repeated in each issue / metric result of each analysis; nothing says when it was first or last seen, nor in which repos.
- The dimension types are hard-coded:
  - `DimensionType` (`tid`, `aid`) and `DIMENSION_VALUE_PATTERN` in [dimension.constants.ts](../../packages/constants/src/dimension.constants.ts); their labels (`Tenant`, `Account`, `All tenants`…) in [lookups.constants.ts](../../apps/web/src/modules/lookups/lookups.constants.ts).
  - Adding a type means a code change in the constants, the converters (`extractDimensions`), the readers (`dimensionValues` loops on `DimensionType`) and the web labels.
- Three unrelated places identify the same value by `type` + `value`, with no foreign key between them:
  - the JSONB items of issues / metric results;
  - `subjects` of type `DIMENSION` (`[dimension:tid:<id>]`, parts of the `TENANT_PAGE_*` composites, [subject.ts](../../apps/api/src/modules/subjects/subject.ts));
  - `lookups` (`type` mapped to the column `key`, `value`, `display`), the only place with a readable name, entered by hand ([lookups module](../../apps/api/src/modules/lookups/)).
- Listing values is computed on each request:
  - filter options aggregate `jsonb_array_elements` over the issues / metric results of one analysis result (`dimensionOptionsSql`, 100 per type);
  - `useLookupText` loads every lookup in one request to resolve displays ([use-lookup-text.ts](../../apps/web/src/modules/lookups/hooks/use-lookup-text.ts));
  - nothing lists every value seen across analyses, nor the ones without a display.
- Lookup data is disconnected from what is seen: a lookup can name an id never logged, and a logged id has no hint that it needs a name; renaming it is the only managed attribute (no notes, no grouping, no link to repos).
- Counts and measures belong to one fact (`count`, `measure` per issue / metric result); there is no total per value across facts or analyses.
- Open points:
  - One `dimensions` table (`type`, `value`, `display`, first/last seen…) replacing `lookups`, with facts referencing it through a join table (`fact_id`, `dimension_id`, `count`, `measure`), or JSONB items keeping a `dimensionId`?
  - Are dimension types data (a `dimension_types` table with key, label, pattern) or still constants?
  - What happens to the `DIMENSION` subjects: do they point to the dimension entity, or are they replaced by it?
  - Migration of the existing JSONB values and lookups (lookups have 1 row today; `issues` / `metric_results` keep their JSONB until migrated).

## Acceptance Criteria

- [x] Currently, the `dimension` saving as `jsonb` -> convert it into `entity`(s)
- [x] Remove `lookup` table and replace by new `dimension`
- [x] New `dimension` support a alias (which will display on title instead of [context:......)

## Solutions

- [x] DB ([schema.prisma](../../apps/api/prisma/schema.prisma), migration `convert_dimensions_into_entities` to create with `pnpm migrate`):
  - `dimensions`: one row per `type` + `value` (unique), `alias`, `first_seen_at`, `last_seen_at`
  - `issue_dimensions` (`issue_id`, `dimension_id`, `count`) and `metric_result_dimensions` (+ `measure`) replace the `dimensions` JSONB columns; deleted with their fact, a used dimension can't be deleted
  - `subjects.dimension_id`: the dimension of a `DIMENSION` subject
  - `lookups` dropped (its `display` becomes `dimensions.alias`); the JSONB values and the lookup are not migrated (0.4.0 data, re-run the analyses)
- [x] API [dimensions module](../../apps/api/src/modules/dimensions/) (replaces `lookups`):
  - `GET /rest/dimensions` (page, `type`, ordering by type / value / alias / last seen), `GET|PATCH /rest/dimensions/:id` (alias, empty clears it)
  - `DimensionsService.link`: saves the values an analysis sees (new ones created, `last_seen_at` moved) and gives the join rows of each issue / metric result; `toOptions` for filters
  - `Permission.MANAGER_DIMENSION` (`manager:dimension`) replaces `manager:lookup`; `DIMENSION_NOT_FOUND`
- [x] Facts: issues and metric results are created with `createManyAndReturn`, then their join rows; views give `dimensions: { id, type, value, alias, count, measure? }`
- [x] Filters by dimension id (`?dimension=<uuid>`, repeatable); options from the join tables (counts summed, 100 per type)
- [x] Alias instead of tokens: a `DIMENSION` subject has `alias` in its view; `expandSubject` shows a dimension part as its alias, else `tid:<id>`, e.g. `P95 load duration per page and tenant on reload · [page-load][route] /agenda · Acme`; copies / exports write `Acme×12`
- [x] Web: menu `Dimensions` (`/dimensions`): list (type filter, sort, pagination), page with type, value, first / last seen and the alias form; `LookupText` and the lookups module removed (names come from the API)
- [x] Docs: [dimensions.md](../../docs/dimensions.md), [users.md](../../docs/users.md)
