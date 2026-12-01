-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "offset_day" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "offset_time" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "job_cron_triggers" (
    "id" UUID NOT NULL,
    "job_id" UUID NOT NULL,
    "cron_expression" VARCHAR(100) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "job_cron_triggers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_manual_triggers" (
    "job_id" UUID NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "job_manual_triggers_pkey" PRIMARY KEY ("job_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "job_cron_triggers_job_id_cron_expression_key" ON "job_cron_triggers"("job_id", "cron_expression");

-- AddForeignKey
ALTER TABLE "job_cron_triggers" ADD CONSTRAINT "job_cron_triggers_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_manual_triggers" ADD CONSTRAINT "job_manual_triggers_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- MoveData: each job keeps its schedule and active state as a cron trigger, and Run as an active manual trigger
INSERT INTO "job_cron_triggers" ("id", "job_id", "cron_expression", "is_active")
SELECT gen_random_uuid(), "id", "cron_expression", "is_active" FROM "jobs";

INSERT INTO "job_manual_triggers" ("job_id", "is_active")
SELECT "id", true FROM "jobs";

-- AlterTable
ALTER TABLE "jobs" DROP COLUMN "cron_expression",
DROP COLUMN "is_active";
