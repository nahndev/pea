/*
  Warnings:

  - You are about to drop the column `dimensions` on the `issues` table. All the data in the column will be lost.
  - You are about to drop the column `dimensions` on the `metric_results` table. All the data in the column will be lost.
  - You are about to drop the `lookups` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropIndex
DROP INDEX "issues_dimensions_idx";

-- DropIndex
DROP INDEX "metric_results_dimensions_idx";

-- AlterTable
ALTER TABLE "issues" DROP COLUMN "dimensions";

-- AlterTable
ALTER TABLE "metric_results" DROP COLUMN "dimensions";

-- AlterTable
ALTER TABLE "subjects" ADD COLUMN     "dimension_id" UUID;

-- DropTable
DROP TABLE "lookups";

-- CreateTable
CREATE TABLE "dimensions" (
    "id" UUID NOT NULL,
    "type" VARCHAR(20) NOT NULL,
    "value" VARCHAR(255) NOT NULL,
    "alias" VARCHAR(255),
    "first_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dimensions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "issue_dimensions" (
    "issue_id" UUID NOT NULL,
    "dimension_id" UUID NOT NULL,
    "count" INTEGER NOT NULL,

    CONSTRAINT "issue_dimensions_pkey" PRIMARY KEY ("issue_id","dimension_id")
);

-- CreateTable
CREATE TABLE "metric_result_dimensions" (
    "metric_result_id" UUID NOT NULL,
    "dimension_id" UUID NOT NULL,
    "count" INTEGER NOT NULL,
    "measure" DOUBLE PRECISION,

    CONSTRAINT "metric_result_dimensions_pkey" PRIMARY KEY ("metric_result_id","dimension_id")
);

-- CreateIndex
CREATE INDEX "dimensions_last_seen_at_idx" ON "dimensions"("last_seen_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "dimensions_type_value_key" ON "dimensions"("type", "value");

-- CreateIndex
CREATE INDEX "issue_dimensions_dimension_id_idx" ON "issue_dimensions"("dimension_id");

-- CreateIndex
CREATE INDEX "metric_result_dimensions_dimension_id_idx" ON "metric_result_dimensions"("dimension_id");

-- AddForeignKey
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_dimension_id_fkey" FOREIGN KEY ("dimension_id") REFERENCES "dimensions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issue_dimensions" ADD CONSTRAINT "issue_dimensions_issue_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issue_dimensions" ADD CONSTRAINT "issue_dimensions_dimension_id_fkey" FOREIGN KEY ("dimension_id") REFERENCES "dimensions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metric_result_dimensions" ADD CONSTRAINT "metric_result_dimensions_metric_result_id_fkey" FOREIGN KEY ("metric_result_id") REFERENCES "metric_results"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metric_result_dimensions" ADD CONSTRAINT "metric_result_dimensions_dimension_id_fkey" FOREIGN KEY ("dimension_id") REFERENCES "dimensions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
