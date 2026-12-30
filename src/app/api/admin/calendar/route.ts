import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth-guard";
import {
  computeFinanceSummary,
  createAppointment,
  enrichAppointmentsWithServicePrices,
  listAppointments,
  listExpenses,
  parsePriceUah,
} from "@/lib/calendar-store";
import { getRepository } from "@/lib/db";
import { getGoogleCalendarStatus, getLastGoogleCalendarError } from "@/lib/google-calendar";

export const dynamic = "force-dynamic";

const createAppointmentSchema = z.object({
  patientName: z.string().trim().min(2, "Введіть ім'я пацієнта.").max(120),
  phone: z.string().trim().min(6, "Введіть коректний телефон.").max(40),
  email: z.string().trim().email().max(160).optional().or(z.literal("")),
  serviceId: z.string().trim().max(120).optional().or(z.literal("")),
  serviceName: z.string().trim().max(180).optional().or(z.literal("")),
  doctorId: z.string().trim().max(120).optional().or(z.literal("")),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Оберіть дату."),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Оберіть час."),
  durationMin: z.coerce.number().int().min(15).max(240).optional(),
  priceUah: z.coerce.number().min(0).max(1_000_000).optional(),
  status: z.enum(["scheduled", "completed", "cancelled"]).optional(),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  leadId: z.string().trim().max(120).optional().or(z.literal("")),
});

export async function GET(request: Request) {
  const guard = await requireAdminApi("leads:read");
  if (guard.response) return guard.response;

  const url = new URL(request.url);
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const rawMonth = url.searchParams.get("month");
  const month = rawMonth && /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : defaultMonth;

  const repo = getRepository();
  const [rawAppointments, expenses, { services }] = await Promise.all([
    listAppointments({ month }),
    listExpenses(month),
    repo.getServices(),
  ]);

  const appointments = enrichAppointmentsWithServicePrices(rawAppointments, services);

  return NextResponse.json({
    month,
    appointments,
    expenses,
    summary: computeFinanceSummary(appointments, expenses),
    google: getGoogleCalendarStatus(),
  });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("leads:write");
  if (guard.response) return guard.response;

  try {
    const body = await request.json();
    const parsed = createAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні дані запису." },
        { status: 400 }
      );
    }

    const repo = getRepository();
    const [{ services }, doctors] = await Promise.all([
      repo.getServices(),
      repo.listDoctors({ includeInactive: true }),
    ]);

    const service = parsed.data.serviceId
      ? services.find((s) => s.id === parsed.data.serviceId)
      : undefined;
    const doctor = parsed.data.doctorId
      ? doctors.find((d) => d.id === parsed.data.doctorId)
      : undefined;

    const serviceName = parsed.data.serviceName || service?.title || "Консультація";
    const durationMin = parsed.data.durationMin ?? service?.durationMin ?? 30;
    const priceUah =
      parsed.data.priceUah !== undefined
        ? parsed.data.priceUah
        : parsePriceUah(service?.priceLabel);

    const appointment = await createAppointment({
      patientName: parsed.data.patientName,
      phone: parsed.data.phone,
      email: parsed.data.email || undefined,
      serviceId: service?.id,
      serviceName,
      doctorId: doctor?.id,
      doctorName: doctor?.fullName,
      date: parsed.data.date,
      startTime: parsed.data.startTime,
      durationMin,
      priceUah: priceUah > 0 ? priceUah : parsePriceUah(service?.priceLabel),
      status: parsed.data.status ?? "scheduled",
      notes: parsed.data.notes || undefined,
      leadId: parsed.data.leadId || undefined,
    });

    revalidatePath("/admin/calendar");
    revalidatePath("/admin/analytics");
    return NextResponse.json(
      { appointment, googleError: appointment.googleEventId ? null : getLastGoogleCalendarError() },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/admin/calendar failed:", err);
    return NextResponse.json({ error: "Не вдалося створити запис." }, { status: 500 });
  }
}
