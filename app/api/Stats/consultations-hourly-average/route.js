import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const startParam = searchParams.get("startDate");
    const endParam = searchParams.get("endDate");
    const isDay = (s) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

    const now = new Date();
    let startDate;
    let endDate;
    let daysParam;

    if (isDay(startParam)) {
      // --- Période explicite (YYYY-MM-DD), bornée à maintenant
      const [sy, sm, sd] = startParam.split("-").map(Number);
      startDate = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
      if (isDay(endParam)) {
        const [ey, em, ed] = endParam.split("-").map(Number);
        endDate = new Date(ey, em - 1, ed, 23, 59, 59, 999);
      } else {
        endDate = now;
      }
      if (endDate > now) endDate = now;
      daysParam = Math.max(
        1,
        Math.ceil((endDate.getTime() - startDate.getTime()) / 86400000)
      );
    } else {
      // --- Par défaut : N derniers jours
      daysParam = parseInt(searchParams.get("days")) || 7;
      endDate = now;
      startDate = new Date(now);
      startDate.setDate(now.getDate() - daysParam);
    }

    const consultations = await prisma.consultation.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: { createdAt: true },
    });

    if (consultations.length === 0) {
      return NextResponse.json({
        daysAnalyzed: daysParam,
        totalConsultations: 0,
        hourlyAverage: [],
      });
    }

    // --- Count consultations per hour
    const hourlyCounts = Array(24).fill(0);
    consultations.forEach((c) => {
      const hour = new Date(c.createdAt).getHours();
      hourlyCounts[hour]++;
    });

    // --- Compute average per hour (over N days)
    const hourlyAverage = hourlyCounts.map((count, hour) => ({
      hour: `${hour.toString().padStart(2, "0")}:00`,
      average: Number((count / daysParam).toFixed(2)),
      total: count,
    }));

    // --- Return structured data
    return NextResponse.json({
      daysAnalyzed: daysParam,
      totalConsultations: consultations.length,
      hourlyAverage,
    });
  } catch (error) {
    console.error("Error fetching hourly averages:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
