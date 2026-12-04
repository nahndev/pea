-- CreateTable
CREATE TABLE "platform_templates" (
    "id" UUID NOT NULL,
    "platform_type" VARCHAR(20) NOT NULL,
    "schema" VARCHAR(20) NOT NULL,
    "summary" VARCHAR(1000) NOT NULL,
    "description" TEXT NOT NULL,
    "settings" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_templates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "platform_templates_platform_type_schema_key" ON "platform_templates"("platform_type", "schema");
