-- CreateTable
CREATE TABLE "platforms" (
    "id" UUID NOT NULL,
    "type" VARCHAR(20) NOT NULL,
    "url" VARCHAR(1024) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "api_token" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "features" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "settings" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platforms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "issue_subject_links" (
    "id" UUID NOT NULL,
    "issue_subject_id" UUID NOT NULL,
    "platform_type" VARCHAR(20) NOT NULL,
    "key" VARCHAR(255) NOT NULL,
    "url" VARCHAR(1024) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "issue_subject_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "platforms_type_key" ON "platforms"("type");

-- CreateIndex
CREATE UNIQUE INDEX "issue_subject_links_issue_subject_id_platform_type_key" ON "issue_subject_links"("issue_subject_id", "platform_type");

-- AddForeignKey
ALTER TABLE "issue_subject_links" ADD CONSTRAINT "issue_subject_links_issue_subject_id_fkey" FOREIGN KEY ("issue_subject_id") REFERENCES "issue_subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
