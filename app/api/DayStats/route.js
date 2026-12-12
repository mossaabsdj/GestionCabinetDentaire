export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// "YYYY-MM-DD" → Date locale (début ou fin de journée)
function parseDay(param, isEnd = false) {
  if (!param || !/^\d{4}-\d{2}-\d{2}$/.test(param)) return null;
  const [y, m, d] = param.split("-").map(Number);
  return isEnd
    ? new Date(y, m - 1, d, 23, 59, 59, 999)
    : new Date(y, m - 1, d, 0, 0, 0, 0);
}

/**
 * Statistiques d'activité pour une période.
 * Params optionnels : startDate, endDate (YYYY-MM-DD). Par défaut : aujourd'hui.
 */
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const now = new Date();

    const start =
      parseDay(searchParams.get("startDate")) ||
      new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end =
      parseDay(searchParams.get("endDate"), true) ||
      new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const range = { createdAt: { gte: start, lte: end } };

    const [newPatients, ordonnances, consultations, traitements] =
      await Promise.all([
        prisma.patient.count({ where: range }),
        prisma.ordonnance.count({ where: range }),
        prisma.consultation.count({ where: range }),
        prisma.traitement.count({ where: range }),
      ]);

    return NextResponse.json({
      date: now.toLocaleDateString("fr-FR"),
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      newPatients,
      ordonnances,
      consultations,
      traitements,
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
