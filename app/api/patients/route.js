import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// =====================
// GET /api/patients
// =====================

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id"); // optional patient ID

    if (id) {
      // Fetch a single patient by ID
      const patient = await prisma.patient.findUnique({
        where: { id: Number(id) }, // or id if UUID
        include: {
          consultations: {
            orderBy: { createdAt: "desc" },
            include: {
              ordonnance: {
                include: {
                  items: {
                    include: { medicament: true },
                  },
                },
              },
              bilanRecip: {
                include: {
                  items: {
                    include: { bilan: true },
                  },
                },
              },
              justificationRecord: true,
              rendezVous: {
                select: { id: true, date: true, description: true },
              },
              radios: true,
              bilansFiles: true,
              paiements: true,
              consultationsTraitement: {
                include: {
                  traitement: {
                    include: {
                      versements: true,
                    },
                  },
                },
              },
            },
          },
          traitements: {
            orderBy: { createdAt: "desc" },
            include: {
              versements: {
                orderBy: { date: "desc" },
              },
              rendezVous: {
                orderBy: { date: "asc" },
              },
              consultationsTraitement: {
                orderBy: { createdAt: "desc" },
                include: {
                  consultation: {
                    select: {
                      id: true,
                      createdAt: true,
                      motifDeConsultation: true,
                      note: true,
                      ordonnance: {
                        include: {
                          items: {
                            include: { medicament: true },
                          },
                        },
                      },
                      bilanRecip: {
                        include: {
                          items: {
                            include: { bilan: true },
                          },
                        },
                      },
                      rendezVous: {
                        select: { id: true, date: true, description: true },
                      },
                    },
                  },
                },
              },
            },
          },
          ordonnances: {
            orderBy: { createdAt: "desc" },
            include: {
              items: {
                include: { medicament: true },
              },
            },
          },
          bilans: {
            orderBy: { createdAt: "desc" },
            include: {
              items: {
                include: { bilan: true },
              },
            },
          },

          paiements: {
            orderBy: { date: "desc" },
            include: {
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
          },
          vaccinations: {
            orderBy: { dateGiven: "desc" },
            include: {
              vaccine: true,
            },
          },
          radios: {
            orderBy: { createdAt: "desc" },
          },
          bilanFiles: {
            orderBy: { createdAt: "desc" },
          },
          justifications: {
            orderBy: { createdAt: "desc" },
          },
        },
      });

      if (!patient) {
        return NextResponse.json(
          { error: "Patient non trouvé" },
          { status: 404 },
        );
      }

      // Compute financial summary - Strictly separating Treatments and Consultations
      const traitementsEnriched = (patient.traitements || []).map((t) => {
        const totalPaye = (t.versements || []).reduce(
          (sum, v) => sum + (Number(v.montant) || 0),
          0
        );
        const resteAPayer = Math.max(0, (Number(t.prixTotal) || 0) - totalPaye);
        return {
          ...t,
          totalPaye,
          resteAPayer,
        };
      });

      // 1. Soins & Traitements stats
      const totalTraitements = traitementsEnriched
        .filter((t) => t.statut !== "ANNULE")
        .reduce((sum, t) => sum + (Number(t.prixTotal) || 0), 0);

      const payeTraitements = (patient.paiements || [])
        .filter((p) => p.consultationId == null || p.traitementId != null)
        .reduce((sum, p) => sum + (Number(p.montant) || 0), 0);

      const detteTraitements = Math.max(0, totalTraitements - payeTraitements);

      // 2. Consultations stats
      const consultationsEnriched = (patient.consultations || []).map((c) => {
        const hasTreatments = (c.consultationsTraitement || []).length > 0;
        const paid = (c.paiements || []).reduce(
          (sum, p) => sum + (Number(p.montant) || 0),
          0
        );
        const prix = Number(c.prix) || 0;
        const reste = Math.max(0, prix - paid);
        let statutPaiement = "SANS_FRAIS";
        if (prix > 0) {
          if (paid >= prix) statutPaiement = "PAYE";
          else if (paid > 0) statutPaiement = "PARTIEL";
          else statutPaiement = "NON_PAYE";
        }
        return {
          ...c,
          prix,
          hasTreatments,
          totalPaye: paid,
          resteAPayer: reste,
          statutPaiement,
        };
      });

      const totalConsultations = consultationsEnriched.reduce(
        (sum, c) => sum + (c.prix || 0),
        0
      );

      const payeConsultations = (patient.paiements || [])
        .filter((p) => p.consultationId != null && p.traitementId == null)
        .reduce((sum, p) => sum + (Number(p.montant) || 0), 0);

      const detteConsultations = Math.max(
        0,
        totalConsultations - payeConsultations
      );

      // Global aggregates & compatibility fields
      const detteTotale = detteTraitements + detteConsultations;
      const totalGeneral = totalTraitements + totalConsultations;
      const payeGeneral = payeTraitements + payeConsultations;

      const totalDu = totalTraitements;
      const totalPaye = payeTraitements;
      const detteRestante = detteTotale;

      return NextResponse.json({
        ...patient,
        traitements: traitementsEnriched,
        consultations: consultationsEnriched,
        // Separate treatment finances
        totalTraitements,
        payeTraitements,
        detteTraitements,
        // Separate consultation finances
        totalConsultations,
        payeConsultations,
        detteConsultations,
        // Overall totals
        totalGeneral,
        payeGeneral,
        detteTotale,
        // Compatibility
        totalDu,
        totalPaye,
        detteRestante,
      });
    } else {
      // Fetch all patients with treatments, consultations, and payments
      const patients = await prisma.patient.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          traitements: {
            where: { statut: { not: "ANNULE" } },
            select: {
              id: true,
              prixTotal: true,
              statut: true,
            },
          },
          consultations: {
            select: {
              id: true,
              prix: true,
            },
          },
          paiements: {
            select: {
              id: true,
              montant: true,
              traitementId: true,
              consultationId: true,
            },
          },
        },
      });

      const enrichedPatients = patients.map((patient) => {
        // Soins
        const totalTraitements = (patient.traitements || []).reduce(
          (sum, t) => sum + (Number(t.prixTotal) || 0),
          0
        );
        const payeTraitements = (patient.paiements || [])
          .filter((p) => p.consultationId == null || p.traitementId != null)
          .reduce((sum, p) => sum + (Number(p.montant) || 0), 0);
        const detteTraitements = Math.max(0, totalTraitements - payeTraitements);

        // Consultations
        const totalConsultations = (patient.consultations || []).reduce(
          (sum, c) => sum + (Number(c.prix) || 0),
          0
        );
        const payeConsultations = (patient.paiements || [])
          .filter((p) => p.consultationId != null && p.traitementId == null)
          .reduce((sum, p) => sum + (Number(p.montant) || 0), 0);
        const detteConsultations = Math.max(0, totalConsultations - payeConsultations);

        const detteTotale = detteTraitements + detteConsultations;
        const totalGeneral = totalTraitements + totalConsultations;
        const payeGeneral = payeTraitements + payeConsultations;

        const { traitements, consultations, paiements, ...rest } = patient;
        return {
          ...rest,
          // Separate figures
          totalTraitements,
          payeTraitements,
          detteTraitements,
          totalConsultations,
          payeConsultations,
          detteConsultations,
          // Combined / Global
          totalGeneral,
          payeGeneral,
          detteTotale,
          // Backward compatibility: detteRestante includes total debt so credit filter works!
          totalDu: totalTraitements,
          totalPaye: payeTraitements,
          detteRestante: detteTotale,
        };
      });

      return NextResponse.json(enrichedPatients);
    }
  } catch (error) {
    console.error("❌ Error fetching patients:", error);
    return NextResponse.json(
      { error: "Erreur lors du chargement des patients" },
      { status: 500 },
    );
  }
}

// =====================
// POST /api/patients
// =====================
export async function POST(req) {
  try {
    const body = await req.json();
    const {
      nom,
      age,
      telephone,
      adresse,
      antecedents,
      groupeSanguin,
      dateDeNaissance,
      sexe,
    } = body;

    if (!nom || nom.trim() === "") {
      return NextResponse.json({ error: "Nom est requis" }, { status: 400 });
    }

    // Check unique nom
    const existing = await prisma.patient.findFirst({
      where: {
        nom: {
          equals: nom.trim(),
          mode: "insensitive",
        },
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Ce patient existe déjà dans la liste." },
        { status: 400 },
      );
    }

    const validBirthDate =
      dateDeNaissance && !isNaN(new Date(dateDeNaissance).getTime())
        ? new Date(dateDeNaissance)
        : new Date();

    const patient = await prisma.patient.create({
      data: {
        nom: nom.trim(),
        age: age !== undefined && age !== null && age !== "" ? parseInt(age) : null,
        sexe: sexe && sexe.trim() ? sexe.trim() : "Non spécifié",
        telephone: telephone ? telephone.trim() : null,
        adresse: adresse ? adresse.trim() : null,
        antecedents: antecedents ? antecedents.trim() : null,
        groupeSanguin: groupeSanguin || null,
        dateDeNaissance: validBirthDate,
      },
    });

    return NextResponse.json(patient);
  } catch (error) {
    console.error("❌ Error creating patient:", error);
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "Ce patient existe déjà dans la liste." },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: "Erreur lors de la création du patient: " + error.message },
      { status: 500 },
    );
  }
}

// =====================
// PUT /api/patients
// =====================
export async function PUT(req) {
  try {
    const body = await req.json();
    const {
      id,
      nom,
      age,
      telephone,
      dateDeNaissance,
      sexe,
      adresse,
      antecedents,
      groupeSanguin,
    } = body;

    if (!id) {
      return NextResponse.json(
        { error: "L'identifiant du patient (ID) est requis" },
        { status: 400 },
      );
    }

    const dataToUpdate = {};

    if (nom !== undefined) {
      if (!nom || nom.trim() === "") {
        return NextResponse.json(
          { error: "Le nom ne peut pas être vide" },
          { status: 400 },
        );
      }
      dataToUpdate.nom = nom.trim();
    }

    if (sexe !== undefined && sexe !== null && sexe !== "") {
      dataToUpdate.sexe = sexe.trim();
    }

    if (age !== undefined) {
      dataToUpdate.age =
        age !== null && age !== "" ? parseInt(age) : null;
    }

    if (telephone !== undefined) {
      dataToUpdate.telephone = telephone ? telephone.trim() : null;
    }

    if (adresse !== undefined) {
      dataToUpdate.adresse = adresse ? adresse.trim() : null;
    }

    if (antecedents !== undefined) {
      dataToUpdate.antecedents = antecedents ? antecedents.trim() : null;
    }

    if (groupeSanguin !== undefined) {
      dataToUpdate.groupeSanguin = groupeSanguin || null;
    }

    if (dateDeNaissance !== undefined && dateDeNaissance !== null && dateDeNaissance !== "") {
      const parsedDate = new Date(dateDeNaissance);
      if (!isNaN(parsedDate.getTime())) {
        dataToUpdate.dateDeNaissance = parsedDate;
      }
    }

    const updated = await prisma.patient.update({
      where: { id: Number(id) },
      data: dataToUpdate,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("❌ Error updating patient:", error);
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "Ce patient existe déjà dans la liste." },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour du patient: " + error.message },
      { status: 500 },
    );
  }
}

// =====================
// DELETE /api/patients?id=1
// =====================
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "ID du patient requis" },
        { status: 400 },
      );
    }

    await prisma.patient.delete({ where: { id: Number(id) } });

    return NextResponse.json({ message: "Patient supprimé avec succès" });
  } catch (error) {
    console.error("❌ Error deleting patient:", error);
    return NextResponse.json(
      { error: "Erreur lors de la suppression du patient" },
      { status: 500 },
    );
  }
}
