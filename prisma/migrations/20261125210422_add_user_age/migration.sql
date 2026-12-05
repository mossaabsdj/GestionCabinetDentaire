-- AlterTable
ALTER TABLE "public"."Cabinet" ADD COLUMN     "prixConsultation" DOUBLE PRECISION DEFAULT 2000;

-- AlterTable
ALTER TABLE "public"."Consultation" ADD COLUMN     "prix" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "public"."Paiement" ADD COLUMN     "consultationId" INTEGER;

-- AddForeignKey
ALTER TABLE "public"."Paiement" ADD CONSTRAINT "Paiement_consultationId_fkey" FOREIGN KEY ("consultationId") REFERENCES "public"."Consultation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
