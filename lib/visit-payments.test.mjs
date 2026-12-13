import test from "node:test";
import assert from "node:assert/strict";
import { belongsToVisit, paymentFilterForVisit } from "./visit-payments.mjs";

const tag = id => `S\u00e9ance consultation #${id}`;
const payments = [10, 1, 11].map((id, i) => ({
  patientId: 7, traitementId: 42, consultationId: null,
  sessionConsultationId: id,
  createdAt: new Date(2026, 0, 1, 10, i),
  note: i === 1 ? `Acompte (${tag(id)})` : tag(id),
  montant: (i + 1) * 1000,
}));

test("deleting the middle visit preserves both nearby payments and their total", () => {
  const filter = paymentFilterForVisit(7, 1);
  assert.deepEqual(filter, { patientId: 7, OR: [
    { consultationId: 1 },
    { sessionConsultationId: 1 },
  ] });
  const remaining = payments.filter(p => !belongsToVisit(p, 1));
  assert.deepEqual(remaining, [payments[0], payments[2]]);
  assert.equal(remaining.reduce((sum, p) => sum + p.montant, 0), 4000);
});

test("explicit links take priority and ambiguous notes stay untouched", () => {
  assert.equal(belongsToVisit({ consultationId: 10, note: tag(1) }, 1), false);
  assert.equal(belongsToVisit({ consultationId: 1, note: null }, 1), true);
  for (const note of [null, tag(1), "Facture #1", tag(10), tag(11), ""]) {
    assert.equal(belongsToVisit({ note }, 1), false);
  }
});

test("the session survives edited, cleared and misleading notes", () => {
  for (const note of ["Solde", null, tag(10)]) {
    const payment = { sessionConsultationId: 1, note };
    assert.equal(belongsToVisit(payment, 1), true);
    assert.equal(belongsToVisit(payment, 10), false);
  }
});
