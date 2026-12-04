# Add button to delete an analysis

## Currently

- An analysis cannot be deleted; it only goes away when its repo is deleted (`Analysis.repo` is `onDelete: Cascade` in [schema.prisma](../../apps/api/prisma/schema.prisma)).
- API ([analyses.controller.ts](../../apps/api/src/modules/analyses/analyses.controller.ts)) on `/rest/analyses` only has `POST` (create) and `GET :id`; there is no `DELETE`.
- Data owned by an analysis already cascades from `analyses`:
  - `api_analysis_data`, `analysis_results` → `issues`, `metric_results` → their condition results.
  - `subjects` / `issue_subjects` are shared across analyses (`onDelete: Restrict` from issues), so they are not removed with it.
- An analysis may still be running (`AnalysisResult.status` `RUNNING`, `useAnalysisRunning` in the web).
- Web:
  - The analysis page header ([analysis-header.tsx](../../apps/web/src/modules/analyses/components/analysis-header.tsx)) only has a `Re-analyse` button, behind `Permission.REPO_ANALYSIS`.
  - The analyses list of a repo ([analysis-list-view.tsx](../../apps/web/src/modules/analyses/components/analysis-list-view.tsx)) has no row action to delete.
- Wanted: a button to delete an analysis (with its results, issues and metrics), e.g. a wrong or test run.

## Acceptance Criteria

- [x] In right of button `re-analysis` of page `/analysis/:id`
- [x] Add button delete
- [x] When click button, show confirmation
- [x] When click submit, cleanup all result of that analysis

## Solutions

- [x] API: `DELETE /rest/analyses/:id` ([analyses.controller.ts](../../apps/api/src/modules/analyses/analyses.controller.ts)), `204`, behind `repo:delete` like deleting a repo; unknown id → `404 ANALYSIS_NOT_FOUND`.
  - `AnalysesRepository.delete` removes the analysis in a transaction and returns its uploaded log; results, issues and metric results cascade, shared subjects are kept.
  - `AnalysesService.remove` then deletes the log file from the upload storage.
- [x] Web: [delete-analysis-dialog.tsx](../../apps/web/src/modules/analyses/components/delete-analysis-dialog.tsx), a `Delete` button right of `Re-analyse` in [analysis-header.tsx](../../apps/web/src/modules/analyses/components/analysis-header.tsx) (only with `repo:delete`), opening a confirmation; on submit it goes back to the repo's analyses list.
- [x] `useDeleteAnalysis` refreshes the repo's analyses list and counts.
