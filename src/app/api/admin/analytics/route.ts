import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository, type AnalyticsPeriodDays } from "@/lib/db";
import { computeSiteTrafficAnalytics } from "@/lib/site-analytics";
import { listSiteEvents } from "@/lib/tracking-store";

export async function GET(request: Request) {
  const guard = await requireAdminApi("analytics:read");
  if (guard.response) return guard.response;

  const { searchParams } = new URL(request.url);
  const rawDays = Number(searchParams.get("days") || "14");
  const days: AnalyticsPeriodDays = rawDays === 7 || rawDays === 30 ? rawDays : 14;

  const [analytics, events] = await Promise.all([
    getRepository().getAnalytics(days),
    listSiteEvents(days * 2),
  ]);

  const traffic = computeSiteTrafficAnalytics(events, days);
  return NextResponse.json({ ...analytics, traffic });
}
