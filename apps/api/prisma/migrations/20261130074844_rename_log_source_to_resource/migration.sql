-- RenameTable: data is kept
ALTER TABLE "log_sources" RENAME TO "resources";
ALTER TABLE "resources" RENAME CONSTRAINT "log_sources_pkey" TO "resources_pkey";
ALTER INDEX "log_sources_name_key" RENAME TO "resources_name_key";

-- RenameColumn
ALTER TABLE "analysis_tasks" RENAME COLUMN "log_source_id" TO "resource_id";
ALTER TABLE "analysis_tasks" RENAME CONSTRAINT "analysis_tasks_log_source_id_fkey" TO "analysis_tasks_resource_id_fkey";
ALTER INDEX "analysis_tasks_log_source_id_idx" RENAME TO "analysis_tasks_resource_id_idx";

-- RenamePermissions: manager:log-source → manager:resource
UPDATE "groups"
SET "permissions" = array_replace("permissions", 'manager:log-source', 'manager:resource')
WHERE 'manager:log-source' = ANY("permissions");
