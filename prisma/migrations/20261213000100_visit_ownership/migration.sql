BEGIN;
-- DropForeignKey
ALTER TABLE "public"."OrdonnanceItem" DROP CONSTRAINT "OrdonnanceItem_medicamentId_fkey";

-- DropForeignKey
ALTER TABLE "public"."BilanItem" DROP CONSTRAINT "BilanItem_bilanId_fkey";

-- DropForeignKey
ALTER TABLE "public"."BilanTypeItem" DROP CONSTRAINT "BilanTypeItem_bilanId_fkey";

-- DropForeignKey
ALTER TABLE "public"."RecetteTypeItem" DROP CONSTRAINT "RecetteTypeItem_medicamentId_fkey";

-- AlterTable
ALTER TABLE "public"."RendezVous" ADD COLUMN     "createdByConsultationId" INTEGER;

-- AlterTable
ALTER TABLE "public"."ConsultationTraitement" ADD COLUMN     "createdHere" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "public"."Paiement" ADD COLUMN     "sessionConsultationId" INTEGER;

-- CreateIndex
CREATE INDEX "RendezVous_createdByConsultationId_idx" ON "public"."RendezVous"("createdByConsultationId");

-- CreateIndex
CREATE INDEX "Paiement_sessionConsultationId_idx" ON "public"."Paiement"("sessionConsultationId");

-- AddForeignKey
ALTER TABLE "public"."RendezVous" ADD CONSTRAINT "RendezVous_createdByConsultationId_fkey" FOREIGN KEY ("createdByConsultationId") REFERENCES "public"."Consultation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."OrdonnanceItem" ADD CONSTRAINT "OrdonnanceItem_medicamentId_fkey" FOREIGN KEY ("medicamentId") REFERENCES "public"."Medicament"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."BilanItem" ADD CONSTRAINT "BilanItem_bilanId_fkey" FOREIGN KEY ("bilanId") REFERENCES "public"."Bilan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."BilanTypeItem" ADD CONSTRAINT "BilanTypeItem_bilanId_fkey" FOREIGN KEY ("bilanId") REFERENCES "public"."Bilan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."RecetteTypeItem" ADD CONSTRAINT "RecetteTypeItem_medicamentId_fkey" FOREIGN KEY ("medicamentId") REFERENCES "public"."Medicament"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Paiement" ADD CONSTRAINT "Paiement_sessionConsultationId_fkey" FOREIGN KEY ("sessionConsultationId") REFERENCES "public"."Consultation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill only exact application markers with a matching patient and treatment link.
UPDATE "Paiement" p SET "sessionConsultationId" = c.id
FROM "Consultation" c
JOIN "ConsultationTraitement" ct ON ct."consultationId" = c.id
WHERE p."patientId" = c."patientId" AND p."traitementId" = ct."traitementId"
  AND p."consultationId" IS NULL
  AND (p.note = 'Séance consultation #' || c.id
    OR p.note LIKE '% (Séance consultation #' || c.id || ')');

COMMIT;
