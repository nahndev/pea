# Lookup data, context and composite subjects

## Terminology

| Term                | Meaning                                                                                                   | Example                                   |
| ------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| **Context key**     | Name of a value carried by every log line, outside the measure itself                                     | `tid`                                     |
| **Context value**   | Raw value of a context key on a log line                                                                  | `33c1bde5-2fab-4c17-9689-8556bf4058e7`    |
| **Context token**   | `[context:<key>:<value>]`, how a context value is written in a subject                                    | `[context:tid:33c1bde5-…]`                |
| **Context subject** | Subject of type `CONTEXT`; its description is a context token (name: the value, context: the key)         | the tenant `33c1bde5-…`                   |
| **Composite subject** | Subject of type `COMPOSITE` made of ordered **parts** (other subjects), e.g. a tenant and a page    | tenant `Acme` × page `/agenda`            |
| **Subject token**   | `[subject:<uuid>]`, how a composite subject refers to a part in its description                          | `[subject:1774ce23-…] [subject:9a0c…]`     |
| **Tenant**          | Customer instance of the Leaneo app, identified by its tenant id `tid` (`context.batch.tid` in the log)   |                                           |
| **Per-tenant metric** | Metric measured once per tenant: `TENANT_P50`, `TENANT_P90`, `TENANT_P95`                              | `P95 duration per tenant`                 |
| **Per tenant and page metric** | Metric measured once per tenant × page (composite subject): `TENANT_PAGE_FROM_ROUTE_P95`, `TENANT_PAGE_RELOAD_P95` | `P95 load duration per tenant and page on reload` |
| **Lookup**          | One Lookup data item: `key` (a context key), `value` (a context value) and `display` (the name shown)     | `tid` / `33c1bde5-…` / `Acme`             |
| **Display**         | Name shown instead of a context token when a lookup matches its key and value                             | `Acme`                                    |
| **LookupText**      | Web component that shows a text with each context token replaced by its display                           | `P95 duration of Acme`                    |
| **SubjectText**     | Web component that shows a subject: part tokens expanded to the parts' descriptions, then like LookupText | `Acme [page-load][route] /agenda`         |

A result of a per-tenant metric is titled `<percentile> duration of <context token>`, e.g.
`P95 duration of [context:tid:12121212121]`, shown as `P95 duration of Acme` when the lookup `tid` / `12121212121` exists.

## Lookup data

Menu `Lookup data` (`/lookups`, permission `manager:lookup`): one row per `key` + `value`. The key uses letters, digits,
`_ . -` only (no `:`, it separates the key from the value in a context token).

`GET /rest/lookups` is also open to `repo:view`, so every page showing issues or metrics can resolve displays.

## Where displays are shown

`LookupText` / `useLookupText` (`@/modules/lookups`) resolve the subject of:

- issues: list and detail page;
- metrics: results table, trend chart series, subject filters, metric history.

Copies and exports (Copy as title, Copy details, CSV, Markdown, Jira) keep the raw context token, so they stay stable
when a display changes. Without a lookup, or without access to Lookup data, the token is shown as is.

## Composite subjects

A metric measured on several subjects at once (a tenant **and** a page) still has one subject: a `COMPOSITE` one.

- Its parts are stored in `subject_parts` (`subject_uuid`, `position`, `part_uuid`), and saved as subjects of their own.
- Its description is the subject token of each part, in order: `[subject:<tenant uuid>] [subject:<page uuid>]`, so its
  uuid (v5 of `COMPOSITE:<description>`) only depends on its parts. Its name and context join the parts' ones with ` · `.
- The API returns its `parts` with the subject (`SubjectView.parts`).
- Filters match a composite subject by itself or by any of its parts:
  - metric `include` / `exclude` (pick a tenant to measure only its pages);
  - the subject filter of an analysis's metric results, which lists the parts too (all pages of a tenant, all tenants
    of a page).
- Display: `SubjectText` / `useSubjectText` expand part tokens then resolve lookups. Tooltips, copies and exports use
  `expandSubject` (parts expanded, context tokens raw).

`TENANT_PAGE_FROM_ROUTE_P95` / `TENANT_PAGE_RELOAD_P95` measure a tenant × page only with at least 20 settled loads
(`MIN_TENANT_PAGE_LOADS`), and keep the 50 slowest (`MAX_TENANT_PAGE_SUBJECTS`).
