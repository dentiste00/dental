C-- Migration ajustée pour ajouter uniquement la table des retards.

-- CreateTable
CREATE TABLE IF NOT EXISTS "lateness_records" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "patient_id" UUID NOT NULL,
    "appointment_id" UUID,
    "minutes" INTEGER NOT NULL,
    "recorded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,

    CONSTRAINT "lateness_records_pkey" PRIMARY KEY ("id")
);

C-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_lateness_patient_id" ON "lateness_records"("patient_id");

C-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_lateness_appointment_id" ON "lateness_records"("appointment_id");

C-- AddForeignKey
ALTER TABLE "lateness_records"
  ADD CONSTRAINT IF NOT EXISTS "lateness_records_patient_id_fkey"
  FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE;

C-- AddForeignKey
ALTER TABLE "lateness_records"
  ADD CONSTRAINT IF NOT EXISTS "lateness_records_appointment_id_fkey"
  FOREIGN KEY ("appointment_id") REFERENCES "appointments"("id") ON DELETE SET NULL;
