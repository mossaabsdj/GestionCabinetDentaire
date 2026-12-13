// Treatment payments use the session marker because finance reports classify
// payments with a consultationId as standalone consultation fees.
function marker(id) {
  return `Séance consultation #${id}`;
}

export function paymentFilterForVisit(patientId, id) {
  const tag = marker(id);
  return {
    patientId,
    OR: [
      { consultationId: id },
      {
        consultationId: null,
        OR: [{ note: tag }, { note: { endsWith: ` (${tag})` } }],
      },
    ],
  };
}

export function belongsToVisit(payment, id) {
  if (payment.consultationId != null) return payment.consultationId === id;
  const tag = marker(id);
  return payment.note === tag || Boolean(payment.note?.endsWith(` (${tag})`));
}

export function editedPaymentNote(previous, next) {
  const note = next?.trim() || "";
  const match = previous?.match(/^(Séance consultation #\d+)$| \((Séance consultation #\d+)\)$/);
  if (!match) return note || null;
  const tag = match[1] || match[2];
  if (!note || note === tag) return tag;
  if (note.endsWith(` (${tag})`)) return note;
  return `${note} (${tag})`;
}
