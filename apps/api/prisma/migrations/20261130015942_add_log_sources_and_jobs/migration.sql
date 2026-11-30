-- CreateTable
CREATE TABLE "log_sources" (
    "id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "type" VARCHAR(20) NOT NULL,
    "file_pattern" VARCHAR(1024) NOT NULL,
    "date_format" VARCHAR(50) NOT NULL DEFAULT 'Y-m-d',
    "time_format" VARCHAR(50) NOT NULL DEFAULT 'H-i-s',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "log_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jobs" (
    "id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "cron_expression" VARCHAR(100) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_tasks" (
    "id" UUID NOT NULL,
    "job_id" UUID NOT NULL,
    "type" VARCHAR(20) NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "job_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analysis_tasks" (
    "job_task_id" UUID NOT NULL,
    "log_source_id" UUID NOT NULL,
    "repo_id" UUID NOT NULL,
    "schema" VARCHAR(20) NOT NULL,
    "add_on" VARCHAR(64),
    "title" VARCHAR(255) NOT NULL,

    CONSTRAINT "analysis_tasks_pkey" PRIMARY KEY ("job_task_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "log_sources_name_key" ON "log_sources"("name");

-- CreateIndex
CREATE UNIQUE INDEX "jobs_name_key" ON "jobs"("name");

-- CreateIndex
CREATE UNIQUE INDEX "job_tasks_job_id_position_key" ON "job_tasks"("job_id", "position");

-- CreateIndex
CREATE INDEX "analysis_tasks_log_source_id_idx" ON "analysis_tasks"("log_source_id");

-- CreateIndex
CREATE INDEX "analysis_tasks_repo_id_idx" ON "analysis_tasks"("repo_id");

-- AddForeignKey
ALTER TABLE "job_tasks" ADD CONSTRAINT "job_tasks_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_tasks" ADD CONSTRAINT "analysis_tasks_job_task_id_fkey" FOREIGN KEY ("job_task_id") REFERENCES "job_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_tasks" ADD CONSTRAINT "analysis_tasks_log_source_id_fkey" FOREIGN KEY ("log_source_id") REFERENCES "log_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_tasks" ADD CONSTRAINT "analysis_tasks_repo_id_fkey" FOREIGN KEY ("repo_id") REFERENCES "repos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
