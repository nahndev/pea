/*
  Warnings:

  - Added the required column `name` to the `job_tasks` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "job_tasks" ADD COLUMN     "name" VARCHAR(255) NOT NULL;
