-- CreateTable
CREATE TABLE "job_histories" (
    "id" UUID NOT NULL,
    "job_id" UUID NOT NULL,
    "trigger" VARCHAR(20) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'RUNNING',
    "task_count" INTEGER NOT NULL,
    "params" JSONB NOT NULL,
    "details" JSONB NOT NULL DEFAULT '[]',
    "logs" JSONB NOT NULL DEFAULT '[]',
    "errors" JSONB NOT NULL DEFAULT '[]',
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),

    CONSTRAINT "job_histories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "job_histories_job_id_started_at_idx" ON "job_histories"("job_id", "started_at" DESC);

-- CreateIndex
CREATE INDEX "job_histories_started_at_idx" ON "job_histories"("started_at" DESC);

-- CreateIndex
CREATE INDEX "job_histories_status_idx" ON "job_histories"("status");

-- AddForeignKey
ALTER TABLE "job_histories" ADD CONSTRAINT "job_histories_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
