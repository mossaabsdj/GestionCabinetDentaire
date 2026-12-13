// Run after npm run build with TEST_DATABASE_URL pointing to a disposable,
// migrated local database named testdeploy. This script inserts synthetic data.
const assert = require("node:assert/strict");
const http = require("node:http");
const url = new URL(process.env.TEST_DATABASE_URL);
assert.equal(url.hostname, "127.0.0.1");
assert.equal(url.pathname, "/testdeploy");
process.env.DATABASE_URL = url.href;
process.env.NODE_ENV = "production";
const db = new (require("../app/generated/prisma").PrismaClient)();
const app = require("next")({ dev: false });
const server = http.createServer(app.getRequestHandler());

async function request(path, method, data, status = 200) {
  const response = await fetch("http://127.0.0.1:" + server.address().port + "/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (status === null) return response.status;
  assert.equal(response.status, status, method + " " + path + " " + JSON.stringify(result));
  return result;
}

async function run() {
  await app.prepare();
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const seed = Date.now();
  const patient = nom => db.patient.create({ data: { nom: nom + seed, sexe: "F", dateDeNaissance: new Date() } });
  const { id: patientId } = await patient("A");
  const other = await patient("B");
  const visit = (body, status) => request("Consulter", "POST", { patientId, ...body }, status);
  const remove = id => request("Consulter?id=" + id, "DELETE");
  const { id: traitementId } = await db.traitement.create({
    data: { patientId, description: "Test", prixTotal: 15000 },
  });
  await visit({ patientId: other.id, traitements: [{ traitementId, versement: { montant: 100 } }] }, 400);
  await visit({ rendezVousDate: new Date(), traitements: [{ nouveauTraitement: { prixTotal: -1 } }] }, 400);
  assert.equal(await db.rendezVous.count({ where: { patientId } }), 0);
  console.log("PASS patient ownership and appointment rollback");

  const single = await visit({ traitements: [{ traitementId }] });
  const unrelated = await db.rendezVous.create({
    data: { patientId, date: new Date(), description: "Consultation #" + single.id + "0" },
  });
  assert.equal((await remove(single.id)).deletedTreatmentsCount, 0);
  await db.rendezVous.findUniqueOrThrow({ where: { id: unrelated.id } });
  const created = await visit({ rendezVousDate: new Date(), traitements: [{
    nouveauTraitement: { description: "New", prixTotal: 1500 }, rendezVous: { date: new Date() },
  }] });
  assert.equal(await db.rendezVous.count({ where: { createdByConsultationId: created.id } }), 2);
  assert.equal((await remove(created.id)).deletedTreatmentsCount, 1);
  assert.equal(await db.rendezVous.count({ where: { patientId } }), 1);
  console.log("PASS existing and visit-created appointments and treatments");

  const visits = [];
  for (const montant of [3000, 5000, 2000]) {
    visits.push(await visit({ traitements: [{ traitementId, versement: { montant } }] }));
  }
  const payment = await db.paiement.findFirstOrThrow({ where: { sessionConsultationId: visits[1].id } });
  await request("versements", "PUT", { id: payment.id, note: "Edited" });
  assert.equal((await remove(visits[1].id)).deletedPaymentsCount, 1);
  const amounts = async () => (await db.paiement.findMany({ where: { traitementId }, orderBy: { id: "asc" } })).map(p => p.montant);
  assert.deepEqual(await amounts(), [3000, 2000]);
  const pay = () => request("versements", "POST", { patientId, traitementId, montant: 8000 }, null);
  assert.deepEqual((await Promise.all([pay(), pay()])).sort(), [201, 400]);
  assert.deepEqual(await amounts(), [3000, 2000, 8000]);
  console.log("PASS three visits, note editing and concurrent payments");

  const { id: consultationId } = await visit({ prix: 2000 });
  const med = await db.medicament.create({ data: { nom: "Med" + seed } });
  const bil = await db.bilan.create({ data: { nom: "Bil" + seed } });
  const medPath = "medicaments/" + med.id;
  assert.equal((await request(medPath, "GET")).id, med.id);
  await request(medPath, "PUT", { nom: "Edited" + seed });
  const rx = await db.ordonnance.create({ data: { patientId, consultationId, items: { create: { medicamentId: med.id } } } });
  const lab = await db.bilanRecip.create({ data: { patientId, consultationId, items: { create: { bilanId: bil.id } } } });
  await request("Ordonnance", "PUT", { id: rx.id, items: [{ medicamentId: -1 }] }, 400);
  await request("BilanRecip", "PUT", { id: lab.id, items: [{ bilanId: -1 }] }, 400);
  await request(medPath, "DELETE", undefined, 409);
  await request("bilans?id=" + bil.id, "DELETE", undefined, 409);
  assert.equal(await db.ordonnanceItem.count({ where: { ordonnanceId: rx.id, medicamentId: med.id } }), 1);
  assert.equal(await db.bilanItem.count({ where: { bilanRecipId: lab.id, bilanId: bil.id } }), 1);
  await request("Ordonnance", "PUT", { id: rx.id, items: [{ medicamentId: med.id, dosage: "Test" }] });
  await request("BilanRecip", "PUT", { id: lab.id, items: [{ bilanId: bil.id, resultat: "Test" }] });
  await remove(consultationId);
  await request(medPath, "DELETE");
  await request("bilans?id=" + bil.id, "DELETE");
  console.log("PASS atomic record edits, catalog protection and medication operations");
}

run().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  server.close();
  await db.$disconnect();
  await app.close();
});
