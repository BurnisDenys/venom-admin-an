import { NextResponse } from "next/server";
import { computeAvailableSlots, listAppointments } from "@/lib/calendar-store";
import { getGoogleCalendarStatus, listGoogleBusySlots } from "@/lib/google-calendar";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const date = url.searchParams.get("date")?.trim() ?? "";
  const rawDuration = Number(url.searchParams.get("duration") ?? "30");
  const durationMin = Number.isFinite(rawDuration) ? Math.max(15, Math.min(180, rawDuration)) : 30;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Некоректна дата (YYYY-MM-DD)." }, { status: 400 });
  }

  const [appointments, googleBusy] = await Promise.all([
    listAppointments({ date }),
    listGoogleBusySlots(date),
  ]);

  const slots = computeAvailableSlots({
    date,
    durationMin,
    appointments,
    googleBusy,
  });

  return NextResponse.json({
    date,
    durationMin,
    slots,
    googleConnected: getGoogleCalendarStatus().connected,
  });
}
