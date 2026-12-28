import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth-guard";
import { deleteAppointment, updateAppointment } from "@/lib/calendar-store";

type Context = { params: Promise<{ id: string }> };

const updateAppointmentSchema = z.object({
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

    const appointment = await updateAppointment(id, parsed.data);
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
