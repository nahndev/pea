/*
  Warnings:

  - You are about to drop the column `dimension_id` on the `subjects` table. All the data in the column will be lost.
  - You are about to drop the `dimensions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `issue_dimensions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `metric_result_dimensions` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "issue_dimensions" DROP CONSTRAINT "issue_dimensions_dimension_id_fkey";

-- DropForeignKey
ALTER TABLE "issue_dimensions" DROP CONSTRAINT "issue_dimensions_issue_id_fkey";

-- DropForeignKey
ALTER TABLE "metric_result_dimensions" DROP CONSTRAINT "metric_result_dimensions_dimension_id_fkey";

-- DropForeignKey
ALTER TABLE "metric_result_dimensions" DROP CONSTRAINT "metric_result_dimensions_metric_result_id_fkey";

-- DropForeignKey
ALTER TABLE "subjects" DROP CONSTRAINT "subjects_dimension_id_fkey";

-- AlterTable
ALTER TABLE "subjects" DROP COLUMN "dimension_id",
ADD COLUMN     "identity_id" UUID;

-- DropTable
DROP TABLE "dimensions";

-- DropTable
DROP TABLE "issue_dimensions";

-- DropTable
DROP TABLE "metric_result_dimensions";

-- CreateTable
CREATE TABLE "identities" (
    "id" UUID NOT NULL,
    "type" VARCHAR(20) NOT NULL,
    "value" VARCHAR(255) NOT NULL,
    "alias" VARCHAR(255),
    "first_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "identities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "identities_last_seen_at_idx" ON "identities"("last_seen_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "identities_type_value_key" ON "identities"("type", "value");

-- AddForeignKey
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_identity_id_fkey" FOREIGN KEY ("identity_id") REFERENCES "identities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
