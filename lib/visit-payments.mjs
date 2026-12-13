export function paymentFilterForVisit(patientId, id) {
  return { patientId, OR: [{ consultationId: id }, { sessionConsultationId: id }] };
}

export function belongsToVisit(payment, id) {
  return (payment.sessionConsultationId ?? payment.consultationId) === id;
}
