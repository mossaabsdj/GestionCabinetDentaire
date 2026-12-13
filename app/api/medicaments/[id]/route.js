import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// ✅ Get one medicament
export async function GET(req, { params }) {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "ID invalide" }, { status: 400 });
  try {
    const medicament = await prisma.medicament.findUnique({
      where: { id },
    });
    if (!medicament) {
      return NextResponse.json({ error: "Non trouvé" }, { status: 404 });
    }
    return NextResponse.json(medicament);
  } catch (error) {
    console.error("Error fetching medicament:", error);
    return NextResponse.json({ error: "Erreur" }, { status: 500 });
  }
}

// ✅ Update medicament
export async function PUT(req, { params }) {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "ID invalide" }, { status: 400 });
  try {
    const data = await req.json();
    const medicament = await prisma.medicament.update({
      where: { id },
      data: { nom: data.nom },
    });
    return NextResponse.json(medicament);
  } catch (error) {
    if (error.code === "P2025") return NextResponse.json({ error: "Introuvable" }, { status: 404 });
    console.error("Error updating medicament:", error);
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour" },
      { status: 500 },
    );
  }
}

// ✅ Delete medicament
export async function DELETE(req, { params }) {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "ID invalide" }, { status: 400 });
  try {
    const removed = await prisma.medicament.deleteMany({
      where: {
        id: Number(id),
        ordonnanceItems: { none: {} },
        recetteTypeItems: { none: {} },
      },
    });
    if (!removed.count) {
      const exists = await prisma.medicament.findUnique({ where: { id: Number(id) }, select: { id: true } });
      if (!exists) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
      return NextResponse.json({ error: "Ce m\u00e9dicament est utilis\u00e9 dans une ordonnance ou un mod\u00e8le." }, { status: 409 });
    }
    return NextResponse.json({ message: "Supprimé avec succès" });
  } catch (error) {
    if (error.code === "P2025") return NextResponse.json({ error: "Introuvable" }, { status: 404 });
    if (error.code === "P2003" || error.message?.includes('code: "23001"')) return NextResponse.json({ error: "Ce m\u00e9dicament est utilis\u00e9 dans une ordonnance ou un mod\u00e8le." }, { status: 409 });
    console.error("Error deleting medicament:", error);
    return NextResponse.json(
      { error: "Erreur lors de la suppression" },
      { status: 500 },
    );
  }
}
