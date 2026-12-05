import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import fs from "fs";
import path from "path";
import { getUploadsDir } from "@/lib/upload-path";

export const dynamic = "force-dynamic";

// ====================
// GET consultations (all or by patientId)
// ====================
export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const patientId = searchParams.get("patientId");

  try {
    const consultations = await prisma.consultation.findMany({
      where: patientId ? { patientId: Number(patientId) } : {},
      include: {
        radios: true,
        bilansFiles: true,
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
        paiements: true,
        patient: { select: { id: true, nom: true } },
        rendezVous: { select: { id: true, date: true, description: true } },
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
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(consultations);
  } catch (error) {
    console.error("GET consultations error:", error);
    return NextResponse.json(
      { error: "Failed to fetch consultations" },
      { status: 500 },
    );
  }
}

// ====================
// POST: Create new consultation
// ====================
export async function POST(req) {
  try {
    const data = await req.json();

    const consultDate = data.createdAt ? new Date(data.createdAt) : new Date();

    // Auto-create RendezVous if provided at top-level
    let rendezVousId = data.rendezVousId ? Number(data.rendezVousId) : null;

    if (!rendezVousId && data.rendezVousDate) {
      const rendezVous = await prisma.rendezVous.create({
        data: {
          patientId: Number(data.patientId),
          traitementId: data.rendezVousTraitementId ? Number(data.rendezVousTraitementId) : null,
          date: new Date(data.rendezVousDate),
          description: data.rendezVousDescription || "Consultation programmée",
        },
      });
      rendezVousId = rendezVous.id;
    }

    const hasTreatments = Array.isArray(data.traitements) && data.traitements.length > 0;
    let consultationPrix = 0;
    if (!hasTreatments) {
      if (data.prix !== undefined && data.prix !== null && !isNaN(parseFloat(data.prix))) {
        consultationPrix = parseFloat(data.prix);
      } else if (data.prixConsultation !== undefined && data.prixConsultation !== null && !isNaN(parseFloat(data.prixConsultation))) {
        consultationPrix = parseFloat(data.prixConsultation);
      } else {
        const cabinet = await prisma.cabinet.findFirst();
        consultationPrix = cabinet?.prixConsultation ?? 2000;
      }
    }

    const consultation = await prisma.$transaction(async (tx) => {
      const createdConsult = await tx.consultation.create({
        data: {
          patientId: Number(data.patientId),
          note: data.note,
          prix: consultationPrix,
          createdAt: consultDate,
          motifDeConsultation: data.motifDeConsultation || null,
          justification:
            typeof data.justification === "string" ? data.justification : null,
          rendezVousId,

          // Justification
          justificationRecord:
            data.justificationRecord ||
            (typeof data.justification === "object" &&
              data.justification !== null) ||
            (typeof data.justification === "string" && data.justification.trim())
              ? {
                  create: {
                    patientId: Number(data.patientId),
                    createdAt: data.createdAt
                      ? new Date(data.createdAt)
                      : undefined,
                    texte:
                      (data.justificationRecord || data.justification)?.texte ||
                      (typeof data.justification === "string" ? data.justification : ""),
                  },
                }
              : undefined,

          // Ordonnance
          ordonnance: data.ordonnance
            ? {
                create: {
                  createdAt: data.createdAt
                    ? new Date(data.createdAt)
                    : undefined,

                  patientId: Number(data.patientId),
                  items: {
                    create: data.ordonnance.items.map((item) => ({
                      medicamentId: item.medicamentId,
                      dosage: item.dosage,
                      frequence: item.frequence,
                      duree: item.duree,
                      quantite: parseInt(item.quantite) || 0,
                    })),
                  },
                },
              }
            : undefined,

          // BilanRecip
          bilanRecip: data.bilanRecip
            ? {
                create: {
                  createdAt: data.createdAt
                    ? new Date(data.createdAt)
                    : undefined,

                  patientId: Number(data.patientId),
                  items: {
                    create: data.bilanRecip.items.map((item) => ({
                      bilanId: item.bilanId,
                      resultat: item.resultat,
                      remarque: item.remarque,
                    })),
                  },
                },
              }
            : undefined,

          // Radios
          radios:
            data.radios && Array.isArray(data.radios) && data.radios.length > 0
              ? {
                  create: data.radios.map((r) => ({
                    patientId: Number(data.patientId),
                    description: r.description || null,
                    fichier: r.fichier || null,
                  })),
                }
              : undefined,
        },
      });

      // Handle attached treatments
      if (Array.isArray(data.traitements) && data.traitements.length > 0) {
        for (const tr of data.traitements) {
          let targetTraitementId = tr.traitementId
            ? Number(tr.traitementId)
            : null;

          // If new treatment creation requested
          if (!targetTraitementId && (tr.nouveauTraitement || tr.prixTotal)) {
            const desc = (tr.nouveauTraitement?.description || tr.description || "").trim();
            const p = parseFloat(tr.nouveauTraitement?.prixTotal ?? tr.prixTotal);
            if (isNaN(p) || p <= 0) {
              throw new Error(
                `Le prix total est obligatoire pour le traitement "${desc}".`
              );
            }
            const newT = await tx.traitement.create({
              data: {
                patientId: Number(data.patientId),
                description: desc,
                dent: tr.nouveauTraitement?.dent?.trim() || tr.dent?.trim() || null,
                prixTotal: p,
                statut: tr.nouveauTraitement?.statut || tr.statut || "EN_COURS",
              },
            });
            targetTraitementId = newT.id;
          }

          if (targetTraitementId) {
            // Create session link with act performed
            await tx.consultationTraitement.create({
              data: {
                consultationId: createdConsult.id,
                traitementId: targetTraitementId,
                acteRealise: tr.acteRealise?.trim() || null,
              },
            });

            // Optional session versement
            if (tr.versement && Number(tr.versement.montant) > 0) {
              const montant = parseFloat(tr.versement.montant);
              const customNote = tr.versement.note?.trim();
              const paymentNote = customNote
                ? `${customNote} (Séance consultation #${createdConsult.id})`
                : `Séance consultation #${createdConsult.id}`;
              await tx.paiement.create({
                data: {
                  patientId: Number(data.patientId),
                  traitementId: targetTraitementId,
                  montant,
                  note: paymentNote,
                  date: tr.versement.date
                    ? new Date(tr.versement.date)
                    : consultDate,
                },
              });
            }

            // Optional next appointment for this treatment
            if (tr.rendezVous && tr.rendezVous.date) {
              await tx.rendezVous.create({
                data: {
                  patientId: Number(data.patientId),
                  traitementId: targetTraitementId,
                  date: new Date(tr.rendezVous.date),
                  description:
                    tr.rendezVous.description?.trim() ||
                    `Prochaine séance de soin (Consultation #${createdConsult.id})`,
                  note: tr.rendezVous.note?.trim() || null,
                },
              });
            }
          }
        }
      }

      // Consultation versement (when consultation has NO treatments)
      const versementMontant =
        data.versement && typeof data.versement === "object"
          ? Number(data.versement.montant)
          : Number(data.versement);

      if (!hasTreatments && !isNaN(versementMontant) && versementMontant > 0) {
        const customNote =
          data.versement && typeof data.versement === "object"
            ? data.versement.note?.trim()
            : data.noteVersement?.trim() || null;
        const paymentNote = customNote
          ? `${customNote} (Consultation #${createdConsult.id})`
          : `Règlement consultation #${createdConsult.id}`;
        const paymentDate =
          data.versement && typeof data.versement === "object" && data.versement.date
            ? new Date(data.versement.date)
            : consultDate;

        await tx.paiement.create({
          data: {
            patientId: Number(data.patientId),
            consultationId: createdConsult.id,
            traitementId: null, // Strictly separate consultation payment
            montant: versementMontant,
            note: paymentNote,
            date: paymentDate,
          },
        });
      } else if (hasTreatments && data.versement && Number(data.versement.montant) > 0) {
        // Fallback for top-level treatment versement if treatments selected
        const montant = parseFloat(data.versement.montant);
        const customNote = data.versement.note?.trim();
        const paymentNote = customNote
          ? `${customNote} (Séance consultation #${createdConsult.id})`
          : `Séance consultation #${createdConsult.id}`;
        await tx.paiement.create({
          data: {
            patientId: Number(data.patientId),
            traitementId: data.versement.traitementId
              ? Number(data.versement.traitementId)
              : null,
            consultationId: null,
            montant,
            note: paymentNote,
            date: data.versement.date
              ? new Date(data.versement.date)
              : consultDate,
          },
        });
      }

      return await tx.consultation.findUnique({
        where: { id: createdConsult.id },
        include: {
          paiements: true,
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
          radios: true,
          rendezVous: true,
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
      });
    });

    return NextResponse.json(consultation);
  } catch (error) {
    console.error("POST consultation error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create consultation" },
      { status: 500 },
    );
  }
}

// ====================
// PUT: Update consultation
// ====================
export async function PUT(req) {
  try {
    const data = await req.json();
    const {
      id,
      patientId,
      note,
      createdAt,
      motifDeConsultation,
      justification,
      justificationRecord,
      rendezVousId,
      rendezVousDate,
      rendezVousDescription,
    } = data;

    if (!id) {
      return NextResponse.json(
        { error: "L'ID de la consultation est requis" },
        { status: 400 },
      );
    }

    // ✅ Build main consultation update data
    const updateData = {
      ...(patientId !== undefined && {
        patient: { connect: { id: Number(patientId) } },
      }),
      ...(note !== undefined && { note }),
      ...(data.prix !== undefined && { prix: parseFloat(data.prix) || 0 }),
      ...(motifDeConsultation !== undefined && { motifDeConsultation }),
      ...(typeof justification === "string" && { justification }),
      ...(createdAt && { createdAt: new Date(createdAt) }),
    };

    // ✅ Handle RendezVous (update or create)
    if (rendezVousDate || rendezVousDescription) {
      if (rendezVousId) {
        // Update existing rendezvous
        await prisma.rendezVous.update({
          where: { id: Number(rendezVousId) },
          data: {
            ...(rendezVousDate && { date: new Date(rendezVousDate) }),
            description: rendezVousDescription || "",
          },
        });
      } else {
        // Create a new rendezvous
        const newRendezVous = await prisma.rendezVous.create({
          data: {
            date: rendezVousDate ? new Date(rendezVousDate) : new Date(),
            description: rendezVousDescription || "",
          },
        });
        updateData.rendezVous = { connect: { id: newRendezVous.id } };
      }
    } else if (rendezVousId) {
      // Clear existing rendezvous
      updateData.rendezVous = { disconnect: true }; // or delete if you want to remove
    }

    // ✅ Handle Justification update / upsert
    const justifPayload =
      justificationRecord ||
      (typeof justification === "object" && justification !== null
        ? justification
        : undefined);
    if (justifPayload !== undefined) {
      if (justifPayload && justifPayload.texte) {
        const resolvedPatientId = patientId
          ? Number(patientId)
          : (
              await prisma.consultation.findUnique({
                where: { id: Number(id) },
                select: { patientId: true },
              })
            )?.patientId;
        await prisma.justification.upsert({
          where: { consultationId: Number(id) },
          create: {
            consultationId: Number(id),
            patientId: Number(resolvedPatientId),
            texte: justifPayload.texte,
          },
          update: {
            texte: justifPayload.texte,
          },
        });
      } else if (justifPayload === null) {
        await prisma.justification.deleteMany({
          where: { consultationId: Number(id) },
        });
      }
    }

    // ✅ Update consultation with new data
    const updated = await prisma.consultation.update({
      where: { id: Number(id) },
      data: updateData,
      include: {
        patient: { select: { id: true, dateDeNaissance: true } },
        rendezVous: true,
        paiements: true,
        justificationRecord: true,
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
        radios: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("❌ PUT consultation error:", error);
    return NextResponse.json(
      { error: "Échec de la mise à jour de la consultation" },
      { status: 500 },
    );
  }
}

// ====================
// DELETE: Delete consultation + related data
// (versements, created treatments, appointments, documents, medical info)
// ====================
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }

    const consultId = Number(id);

    // 1. Fetch consultation and all related records
    const consultation = await prisma.consultation.findUnique({
      where: { id: consultId },
      include: {
        radios: true,
        bilansFiles: true,
        ordonnance: { include: { items: true } },
        bilanRecip: { include: { items: true } },
        justificationRecord: true,
        rendezVous: true,
        consultationsTraitement: {
          include: {
            traitement: {
              include: {
                consultationsTraitement: true,
                versements: true,
                rendezVous: true,
              },
            },
          },
        },
      },
    });

    if (!consultation) {
      return NextResponse.json(
        { error: "Consultation non trouvée" },
        { status: 404 }
      );
    }

    const consultTime = new Date(consultation.createdAt).getTime();

    // 2. Identify treatments created in this consultation
    const createdTraitementsToDelete = [];
    for (const ct of consultation.consultationsTraitement || []) {
      const tr = ct.traitement;
      if (!tr) continue;

      const otherConsultations = (tr.consultationsTraitement || []).filter(
        (otherCt) => otherCt.consultationId !== consultId
      );

      const trTime = new Date(tr.createdAt).getTime();
      const ctTime = new Date(ct.createdAt).getTime();

      // Treatment was created during this consultation session if:
      // - It has no other consultations attached, AND
      // - Either its creation time matches the consultation (within 15 min) or its link time (within 2 min)
      const isCreatedInThisVisit =
        otherConsultations.length === 0 &&
        (Math.abs(trTime - consultTime) <= 15 * 60 * 1000 ||
          Math.abs(trTime - ctTime) <= 2 * 60 * 1000);

      if (isCreatedInThisVisit) {
        createdTraitementsToDelete.push(tr);
      }
    }

    const createdTraitementIds = new Set(
      createdTraitementsToDelete.map((t) => t.id)
    );

    // 3. Identify payments (versements) belonging to this consultation
    const paymentsToDeleteIds = new Set();

    // A. All payments on created treatments
    for (const tr of createdTraitementsToDelete) {
      (tr.versements || []).forEach((v) => paymentsToDeleteIds.add(v.id));
    }

    // B. Direct payments attached to this consultation
    const directConsultationPayments = await prisma.paiement.findMany({
      where: { consultationId: consultId },
      select: { id: true },
    });
    directConsultationPayments.forEach((p) => paymentsToDeleteIds.add(p.id));

    // B. Tag-based payments for this patient (e.g. note contains "#consultId")
    const tagMatches = await prisma.paiement.findMany({
      where: {
        patientId: consultation.patientId,
        note: { contains: `#${consultId}` },
      },
      select: { id: true },
    });
    tagMatches.forEach((p) => paymentsToDeleteIds.add(p.id));

    // C. Session payments on existing treatments
    for (const ct of consultation.consultationsTraitement || []) {
      const tr = ct.traitement;
      if (!tr || createdTraitementIds.has(tr.id)) continue;

      for (const v of tr.versements || []) {
        if (paymentsToDeleteIds.has(v.id)) continue;

        // Note contains consultation ID
        if (v.note && v.note.includes(`#${consultId}`)) {
          paymentsToDeleteIds.add(v.id);
          continue;
        }

        // Timestamp match within 5 minutes of consultation or ct link
        const vTime = new Date(v.createdAt || v.date).getTime();
        const ctTime = new Date(ct.createdAt).getTime();
        if (
          (!isNaN(vTime) && !isNaN(consultTime) && Math.abs(vTime - consultTime) <= 5 * 60 * 1000) ||
          (!isNaN(vTime) && !isNaN(ctTime) && Math.abs(vTime - ctTime) <= 5 * 60 * 1000)
        ) {
          paymentsToDeleteIds.add(v.id);
          continue;
        }
      }
    }

    // 4. Identify RendezVous belonging to this consultation
    const rendezVousToDeleteIds = new Set();
    if (consultation.rendezVousId) {
      rendezVousToDeleteIds.add(consultation.rendezVousId);
    }
    for (const tr of createdTraitementsToDelete) {
      (tr.rendezVous || []).forEach((rdv) => rendezVousToDeleteIds.add(rdv.id));
    }
    const rdvTagMatches = await prisma.rendezVous.findMany({
      where: {
        patientId: consultation.patientId,
        OR: [
          { description: { contains: `#${consultId}` } },
          { note: { contains: `#${consultId}` } },
        ],
      },
      select: { id: true },
    });
    rdvTagMatches.forEach((r) => rendezVousToDeleteIds.add(r.id));

    // 5. Execute deletion in atomic transaction
    await prisma.$transaction(async (tx) => {
      // Delete versements
      if (paymentsToDeleteIds.size > 0) {
        await tx.paiement.deleteMany({
          where: { id: { in: Array.from(paymentsToDeleteIds) } },
        });
      }

      // Delete Ordonnance and items
      await tx.ordonnanceItem.deleteMany({
        where: { ordonnance: { consultationId: consultId } },
      });
      await tx.ordonnance.deleteMany({
        where: { consultationId: consultId },
      });

      // Delete BilanRecip and items
      await tx.bilanItem.deleteMany({
        where: { bilanRecip: { consultationId: consultId } },
      });
      await tx.bilanRecip.deleteMany({
        where: { consultationId: consultId },
      });

      // Delete Radios & BilanFiles
      await tx.radio.deleteMany({
        where: { consultationId: consultId },
      });
      await tx.bilanFile.deleteMany({
        where: { consultationId: consultId },
      });

      // Delete Justification
      await tx.justification.deleteMany({
        where: { consultationId: consultId },
      });

      // Delete ConsultationTraitement session links for this consultation
      await tx.consultationTraitement.deleteMany({
        where: { consultationId: consultId },
      });

      // Delete RendezVous
      if (rendezVousToDeleteIds.size > 0) {
        await tx.consultation.update({
          where: { id: consultId },
          data: { rendezVousId: null },
        });
        await tx.rendezVous.deleteMany({
          where: { id: { in: Array.from(rendezVousToDeleteIds) } },
        });
      }

      // Delete Consultation
      await tx.consultation.delete({
        where: { id: consultId },
      });

      // Delete treatments created in this consultation
      for (const tr of createdTraitementsToDelete) {
        await tx.paiement.deleteMany({
          where: { traitementId: tr.id },
        });
        await tx.consultationTraitement.deleteMany({
          where: { traitementId: tr.id },
        });
        await tx.rendezVous.deleteMany({
          where: { traitementId: tr.id },
        });
        await tx.traitement.delete({
          where: { id: tr.id },
        });
      }
    });

    // 6. Safe cleanup of physical files from disk (best effort)
    try {
      const uploadsDir = getUploadsDir();
      const filesToDelete = [
        ...(consultation.radios || []).map((r) => r.fichier),
        ...(consultation.bilansFiles || []).map((b) => b.fichier),
      ].filter(Boolean);

      for (const fileUrl of filesToDelete) {
        if (typeof fileUrl === "string" && fileUrl.startsWith("/uploads/")) {
          const relativePath = fileUrl.replace(/^\/uploads\//, "");
          const fullPath = path.join(/*turbopackIgnore: true*/ uploadsDir, relativePath);
          if (fs.existsSync(/*turbopackIgnore: true*/ fullPath)) {
            fs.unlinkSync(/*turbopackIgnore: true*/ fullPath);
          }
        }
      }
    } catch (fileErr) {
      console.warn("⚠️ Warning: Could not clean up files from disk:", fileErr?.message);
    }

    return NextResponse.json({
      message: "Consultation et toutes ses données associées supprimées avec succès",
      deletedTreatmentsCount: createdTraitementsToDelete.length,
      deletedPaymentsCount: paymentsToDeleteIds.size,
    });
  } catch (error) {
    console.error("DELETE consultation error:", error);
    return NextResponse.json(
      { error: "Échec de la suppression de la consultation: " + (error?.message || "") },
      { status: 500 }
    );
  }
}
