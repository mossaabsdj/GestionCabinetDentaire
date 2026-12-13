// All payment writers lock the patient before reading any outstanding balance.
// PostgreSQL releases the row lock on transaction commit or rollback.
export async function lockPatient(tx, patientId) {
  if (!Number.isSafeInteger(patientId) || patientId <= 0) throw new PaymentError("Patient invalide");
  const rows = await tx.$queryRaw`SELECT id FROM "Patient" WHERE id = ${patientId} FOR UPDATE`;
  if (!rows.length) throw new PaymentError("Patient introuvable");
}

export class PaymentError extends Error {}

export async function checkTreatment(tx, patientId, id, amount = 0) {
  if (!Number.isSafeInteger(id) || id <= 0) throw new PaymentError("Traitement invalide");
  const treatment = await tx.traitement.findUnique({
    where: { id },
    select: { patientId: true, prixTotal: true, versements: { select: { montant: true } } },
  });
  if (treatment?.patientId !== patientId) throw new PaymentError("Traitement incompatible avec ce patient");
  const paid = treatment.versements.reduce((total, p) => total + p.montant, 0);
  if (amount > 0 && paid + amount > treatment.prixTotal + 0.001) {
    throw new PaymentError("Versement trop important pour le solde du traitement");
  }
}
