/*
  Warnings:

  - You are about to drop the `database_analysis_data` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `database_query_stats` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `databases` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "database_analysis_data" DROP CONSTRAINT "database_analysis_data_analysis_id_fkey";

-- DropForeignKey
ALTER TABLE "database_analysis_data" DROP CONSTRAINT "database_analysis_data_database_id_fkey";

-- DropForeignKey
ALTER TABLE "database_query_stats" DROP CONSTRAINT "database_query_stats_database_id_fkey";

-- DropTable
DROP TABLE "database_analysis_data";

-- DropTable
DROP TABLE "database_query_stats";

-- DropTable
DROP TABLE "databases";
