import test from "node:test";
import assert from "node:assert/strict";
import { belongsToVisit, editedPaymentNote, paymentFilterForVisit } from "./visit-payments.mjs";

const tag = id => `S\u00e9ance consultation #${id}`;
const payments = [10, 1, 11].map((id, i) => ({
  patientId: 7, traitementId: 42, consultationId: null,
  createdAt: new Date(2026, 0, 1, 10, i),
  note: i === 1 ? `Acompte (${tag(id)})` : tag(id),
  montant: (i + 1) * 1000,
}));

test("deleting the middle visit preserves both nearby payments and their total", () => {
  const filter = paymentFilterForVisit(7, 1);
  assert.deepEqual(filter, { patientId: 7, OR: [
    { consultationId: 1 },
    { consultationId: null, OR: [{ note: tag(1) }, { note: { endsWith: ` (${tag(1)})` } }] },
  ] });
  const remaining = payments.filter(p => !belongsToVisit(p, 1));
  assert.deepEqual(remaining, [payments[0], payments[2]]);
  assert.equal(remaining.reduce((sum, p) => sum + p.montant, 0), 4000);
});

test("explicit links take priority and ambiguous notes stay untouched", () => {
  assert.equal(belongsToVisit({ consultationId: 10, note: tag(1) }, 1), false);
  assert.equal(belongsToVisit({ consultationId: 1, note: null }, 1), true);
  for (const note of [null, "Facture #1", tag(10), tag(11), ""]) {
    assert.equal(belongsToVisit({ note }, 1), false);
  }
});

test("editing or clearing a note preserves its session", () => {
  const edited = editedPaymentNote(tag(1), "Solde");
  assert.equal(editedPaymentNote(edited, edited), edited);
  assert.equal(editedPaymentNote(edited, ""), tag(1));
  assert.equal(belongsToVisit({ note: edited }, 1), true);
});
