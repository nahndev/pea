-- AlterTable
ALTER TABLE "issues" ADD COLUMN     "dimensions" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "metric_results" ADD COLUMN     "dimensions" JSONB NOT NULL DEFAULT '[]';

-- CreateIndex
CREATE INDEX "issues_dimensions_idx" ON "issues" USING GIN ("dimensions" jsonb_path_ops);

-- CreateIndex
CREATE INDEX "metric_results_dimensions_idx" ON "metric_results" USING GIN ("dimensions" jsonb_path_ops);
