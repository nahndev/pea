-- CreateTable
CREATE TABLE "subject_parts" (
    "subject_uuid" UUID NOT NULL,
    "position" SMALLINT NOT NULL,
    "part_uuid" UUID NOT NULL,

    CONSTRAINT "subject_parts_pkey" PRIMARY KEY ("subject_uuid","position")
);

-- CreateIndex
CREATE INDEX "subject_parts_part_uuid_idx" ON "subject_parts"("part_uuid");

-- AddForeignKey
ALTER TABLE "subject_parts" ADD CONSTRAINT "subject_parts_subject_uuid_fkey" FOREIGN KEY ("subject_uuid") REFERENCES "subjects"("uuid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subject_parts" ADD CONSTRAINT "subject_parts_part_uuid_fkey" FOREIGN KEY ("part_uuid") REFERENCES "subjects"("uuid") ON DELETE RESTRICT ON UPDATE CASCADE;
