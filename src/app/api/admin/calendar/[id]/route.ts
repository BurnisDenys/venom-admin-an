import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth-guard";
import { deleteAppointment, updateAppointment } from "@/lib/calendar-store";
import { getRepository } from "@/lib/db";

type Context = { params: Promise<{ id: string }> };

const updateAppointmentSchema = z.object({
  patientName: z.string().trim().min(2, "Введіть ім'я пацієнта.").max(120).optional(),
  phone: z.string().trim().min(6, "Введіть коректний телефон.").max(40).optional(),
  serviceId: z.string().trim().max(120).optional().or(z.literal("")),
  serviceName: z.string().trim().max(180).optional().or(z.literal("")),
  doctorId: z.string().trim().max(120).optional().or(z.literal("")),
  status: z.enum(["scheduled", "completed", "cancelled"]).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  durationMin: z.coerce.number().int().min(15).max(240).optional(),
  priceUah: z.coerce.number().min(0).max(1_000_000).optional(),
  notes: z.string().max(1000).optional(),
});

export async function PATCH(request: Request, { params }: Context) {
  const guard = await requireAdminApi("leads:write");
  if (guard.response) return guard.response;

  const { id } = await params;
  try {
    const body = await request.json();
    const parsed = updateAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректне оновлення запису." },
        { status: 400 }
      );
    }

    const patch: Parameters<typeof updateAppointment>[1] = {
      ...(parsed.data.patientName !== undefined ? { patientName: parsed.data.patientName } : {}),
      ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone } : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      ...(parsed.data.date !== undefined ? { date: parsed.data.date } : {}),
      ...(parsed.data.startTime !== undefined ? { startTime: parsed.data.startTime } : {}),
      ...(parsed.data.durationMin !== undefined ? { durationMin: parsed.data.durationMin } : {}),
      ...(parsed.data.priceUah !== undefined ? { priceUah: parsed.data.priceUah } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
    };

    if (parsed.data.serviceId !== undefined || parsed.data.doctorId !== undefined) {
      const repo = getRepository();
      const [{ services }, doctors] = await Promise.all([
        parsed.data.serviceId !== undefined ? repo.getServices() : Promise.resolve({ services: [] }),
        parsed.data.doctorId !== undefined ? repo.listDoctors({ includeInactive: true }) : Promise.resolve([]),
      ]);

      if (parsed.data.serviceId !== undefined) {
        const svc = parsed.data.serviceId
          ? services.find((s) => s.id === parsed.data.serviceId)
          : undefined;
        patch.serviceId = svc?.id ?? "";
        patch.serviceName = parsed.data.serviceName || svc?.title || "Консультація";
        if (parsed.data.durationMin === undefined && svc?.durationMin) {
          patch.durationMin = svc.durationMin;
        }
      }

      if (parsed.data.doctorId !== undefined) {
        const doc = parsed.data.doctorId
          ? doctors.find((d) => d.id === parsed.data.doctorId)
          : undefined;
        patch.doctorId = doc?.id ?? "";
        patch.doctorName = doc?.fullName ?? "";
      }
    }

    const appointment = await updateAppointment(id, patch);
    if (!appointment) {
      return NextResponse.json({ error: "Запис не знайдено." }, { status: 404 });
    }
    revalidatePath("/admin/calendar");
    revalidatePath("/admin/analytics");
    return NextResponse.json({ appointment });
  } catch (err) {
    console.error("PATCH /api/admin/calendar/[id] failed:", err);
    return NextResponse.json({ error: "Не вдалося оновити запис." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const guard = await requireAdminApi("leads:write");
  if (guard.response) return guard.response;

  const { id } = await params;
  const deleted = await deleteAppointment(id);
  if (!deleted) {
    return NextResponse.json({ error: "Запис не знайдено." }, { status: 404 });
  }
  revalidatePath("/admin/calendar");
  revalidatePath("/admin/analytics");
  return NextResponse.json({ ok: true });
}
