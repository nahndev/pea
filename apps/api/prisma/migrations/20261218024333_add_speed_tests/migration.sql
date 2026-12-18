-- CreateTable
CREATE TABLE "speed_test_runs" (
    "id" UUID NOT NULL,
    "size_mb" INTEGER NOT NULL,
    "user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "speed_test_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "speed_test_results" (
    "id" UUID NOT NULL,
    "run_id" UUID NOT NULL,
    "location" VARCHAR(50) NOT NULL,
    "url" VARCHAR(1024) NOT NULL,
    "bytes" BIGINT,
    "latency_ms" INTEGER,
    "duration_ms" INTEGER,
    "bytes_per_second" BIGINT,
    "error_code" VARCHAR(50),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "speed_test_results_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "speed_test_runs_created_at_idx" ON "speed_test_runs"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "speed_test_results_run_id_location_key" ON "speed_test_results"("run_id", "location");

-- AddForeignKey
ALTER TABLE "speed_test_runs" ADD CONSTRAINT "speed_test_runs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "speed_test_results" ADD CONSTRAINT "speed_test_results_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "speed_test_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
