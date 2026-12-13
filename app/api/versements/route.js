import { lockPatient, PaymentError } from "@/lib/payment-lock";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// =====================
// GET /api/versements
// =====================
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const patientId = searchParams.get("patientId");
    const traitementId = searchParams.get("traitementId");
    const consultationId = searchParams.get("consultationId");
    const typeParam = searchParams.get("type"); // "traitement" | "consultation" | "all"
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");
    const q = searchParams.get("q")?.trim();

    const where = {};
    if (patientId) where.patientId = Number(patientId);
    if (traitementId) where.traitementId = Number(traitementId);
    if (consultationId) where.consultationId = Number(consultationId);

    if (typeParam === "traitement") {
      where.traitementId = { not: null };
    } else if (typeParam === "consultation") {
      where.consultationId = { not: null };
    }

    if (startDateParam || endDateParam) {
      where.date = {};
      if (startDateParam) {
        const s = new Date(startDateParam);
        s.setHours(0, 0, 0, 0);
        where.date.gte = s;
      }
      if (endDateParam) {
        const e = new Date(endDateParam);
        e.setHours(23, 59, 59, 999);
        where.date.lte = e;
      }
    }

    if (q) {
      where.OR = [
        { patient: { nom: { contains: q, mode: "insensitive" } } },
        { traitement: { description: { contains: q, mode: "insensitive" } } },
        { consultation: { motifDeConsultation: { contains: q, mode: "insensitive" } } },
        { note: { contains: q, mode: "insensitive" } },
      ];
    }

    const versements = await prisma.paiement.findMany({
      where,
      orderBy: { date: "desc" },
      include: {
        patient: { select: { id: true, nom: true, telephone: true } },
        traitement: {
          select: {
            id: true,
            description: true,
            dent: true,
            prixTotal: true,
            statut: true,
          },
        },
        consultation: {
          select: {
            id: true,
            createdAt: true,
            motifDeConsultation: true,
            prix: true,
          },
        },
      },
    });

    return NextResponse.json(versements);
  } catch (error) {
    console.error("GET /api/versements error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des versements" },
      { status: 500 }
    );
  }
}

// =====================
// POST /api/versements
// =====================
export async function POST(req) {
  try {
    const body = await req.json();
    const { patientId, traitementId, consultationId, montant, note, date } = body;

    if (!patientId) {
      return NextResponse.json(
        { error: "Le patient est obligatoire" },
        { status: 400 }
      );
    }

    const parsedMontant = parseFloat(montant);
    if (isNaN(parsedMontant) || parsedMontant <= 0) {
      return NextResponse.json(
        { error: "Le montant du versement doit être strictement supérieur à 0" },
        { status: 400 }
      );
    }

    return await prisma.$transaction(async (tx) => {
      await lockPatient(tx, Number(patientId));
      // 1. If linked to consultation (consultation payment)
      let consultation = null;
      if (consultationId) {
        consultation = await tx.consultation.findUnique({
          where: { id: Number(consultationId) },
          include: { paiements: true },
        });

        if (!consultation) {
          return NextResponse.json(
            { error: "Consultation introuvable" },
            { status: 404 }
          );
        }

        if (consultation.patientId !== Number(patientId)) {
          return NextResponse.json(
            {
              error:
                "Cette consultation n'appartient pas au patient sélectionné. Impossible d'associer le paiement.",
            },
            { status: 400 }
          );
        }

        const dejaPaye = (consultation.paiements || []).reduce(
          (acc, v) => acc + (Number(v.montant) || 0),
          0
        );
        const reste = Math.max(0, (consultation.prix || 0) - dejaPaye);

        if (parsedMontant > reste + 0.001) {
          return NextResponse.json(
            {
              error: `Le montant (${parsedMontant.toLocaleString(
                "fr-FR"
              )} DZD) dépasse le reste à payer pour cette consultation (${reste.toLocaleString(
                "fr-FR"
              )} DZD)`,
            },
            { status: 400 }
          );
        }
      }

      // 2. If linked to treatment, validate ownership & remaining amount
      let traitement = null;
      if (traitementId) {
        traitement = await tx.traitement.findUnique({
          where: { id: Number(traitementId) },
          include: { versements: true },
        });

        if (!traitement) {
          return NextResponse.json(
            { error: "Traitement introuvable" },
            { status: 404 }
          );
        }

        // Check ownership
        if (traitement.patientId !== Number(patientId)) {
          return NextResponse.json(
            {
              error:
                "Ce traitement n'appartient pas au patient sélectionné. Impossible d'associer le paiement.",
            },
            { status: 400 }
          );
        }

        // Calculate remaining amount
        const dejaPaye = (traitement.versements || []).reduce(
          (acc, v) => acc + (Number(v.montant) || 0),
          0
        );
        const reste = Math.max(0, (traitement.prixTotal || 0) - dejaPaye);

        if (parsedMontant > reste + 0.001) {
          return NextResponse.json(
            {
              error: `Le montant (${parsedMontant.toLocaleString(
                "fr-FR"
              )} DZD) dépasse le reste à payer pour ce traitement (${reste.toLocaleString(
                "fr-FR"
              )} DZD)`,
            },
            { status: 400 }
          );
        }
      }

      const p = await tx.paiement.create({
        data: {
          patientId: Number(patientId),
          traitementId: traitementId ? Number(traitementId) : null,
          consultationId: consultationId ? Number(consultationId) : null,
          montant: parsedMontant,
          note: note?.trim() || null,
          date: date ? new Date(date) : new Date(),
        },
        include: {
          patient: { select: { id: true, nom: true } },
          traitement: {
            select: {
              id: true,
              description: true,
              dent: true,
              prixTotal: true,
              statut: true,
            },
          },
          consultation: {
            select: {
              id: true,
              createdAt: true,
              motifDeConsultation: true,
              prix: true,
            },
          },
        },
      });

      return NextResponse.json(p, { status: 201 });
    });
  } catch (error) {
    if (error instanceof PaymentError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("POST /api/versements error:", error);
    return NextResponse.json(
      { error: error?.message || "Erreur lors de l'enregistrement du versement" },
      { status: 500 }
    );
  }
}

// =====================
// PUT /api/versements
// =====================
export async function PUT(req) {
  try {
    const body = await req.json();
    const { id, montant, note, date } = body;

    const idNum = Number(id);
    if (!idNum || isNaN(idNum)) {
      return NextResponse.json(
        { error: "Identifiant du versement manquant ou invalide" },
        { status: 400 }
      );
    }

    return await prisma.$transaction(async (tx) => {
      const payment = await tx.paiement.findUnique({ where: { id: idNum }, select: { patientId: true } });
      if (!payment) return NextResponse.json({ error: "Versement introuvable" }, { status: 404 });
      await lockPatient(tx, payment.patientId);
      const existing = await tx.paiement.findUnique({
        where: { id: idNum },
        include: {
          traitement: { include: { versements: true } },
          consultation: { include: { paiements: true } },
        },
      });

      if (!existing) {
        return NextResponse.json(
          { error: "Versement introuvable" },
          { status: 404 }
        );
      }

      const updateData = {};
      if (montant !== undefined) {
        const parsed = parseFloat(montant);
        if (isNaN(parsed) || parsed <= 0) {
          return NextResponse.json(
            { error: "Le montant doit être un nombre strictement supérieur à 0" },
            { status: 400 }
          );
        }

        if (existing.traitement) {
          const otherPayments = (existing.traitement.versements || [])
            .filter((v) => v.id !== idNum)
            .reduce((sum, v) => sum + (Number(v.montant) || 0), 0);
          const maxAllowed = Math.max(0, (existing.traitement.prixTotal || 0) - otherPayments);
          if (parsed > maxAllowed + 0.001) {
            return NextResponse.json(
              {
                error: `Le montant (${parsed.toLocaleString("fr-FR")} DZD) dépasse le maximum autorisé pour ce traitement (${maxAllowed.toLocaleString("fr-FR")} DZD)`,
              },
              { status: 400 }
            );
          }
        } else if (existing.consultation) {
          const otherPayments = (existing.consultation.paiements || [])
            .filter((p) => p.id !== idNum)
            .reduce((sum, p) => sum + (Number(p.montant) || 0), 0);
          const maxAllowed = Math.max(0, (existing.consultation.prix || 0) - otherPayments);
          if (parsed > maxAllowed + 0.001) {
            return NextResponse.json(
              {
                error: `Le montant (${parsed.toLocaleString("fr-FR")} DZD) dépasse le maximum autorisé pour cette consultation (${maxAllowed.toLocaleString("fr-FR")} DZD)`,
              },
              { status: 400 }
            );
          }
        }

        updateData.montant = parsed;
      }

      if (note !== undefined) {
        updateData.note = note?.trim() || null;
      }

      if (date) {
        const parsedDate = new Date(date);
        if (!isNaN(parsedDate.getTime())) {
          updateData.date = parsedDate;
        }
      }

      const updated = await tx.paiement.update({
        where: { id: idNum },
        data: updateData,
        include: {
          patient: { select: { id: true, nom: true, telephone: true } },
          traitement: {
            select: {
              id: true,
              description: true,
              dent: true,
              prixTotal: true,
              statut: true,
            },
          },
          consultation: {
            select: {
              id: true,
              createdAt: true,
              motifDeConsultation: true,
              prix: true,
            },
          },
        },
      });

      return NextResponse.json(updated);
    });
  } catch (error) {
    if (error instanceof PaymentError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("PUT /api/versements error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la modification du versement: " + error.message },
      { status: 500 }
    );
  }
}

// =====================
// DELETE /api/versements
// =====================
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    let id = searchParams.get("id");

    if (!id) {
      const body = await req.json().catch(() => ({}));
      id = body?.id;
    }

    if (!id) {
      return NextResponse.json(
        { error: "L'identifiant du versement est requis" },
        { status: 400 }
      );
    }

    await prisma.paiement.delete({
      where: { id: Number(id) },
    });

    return NextResponse.json({
      message: "Versement supprimé avec succès",
    });
  } catch (error) {
    console.error("DELETE /api/versements error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la suppression du versement" },
      { status: 500 }
    );
  }
}

