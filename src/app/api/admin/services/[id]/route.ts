import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { updateServiceSchema } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Params) {
  const guard = await requireAdminApi("services:write");
  if (guard.response) return guard.response;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = updateServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні дані послуги." },
        { status: 400 }
      );
    }

    const updated = await getRepository().updateService(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Послугу не знайдено." }, { status: 404 });
    }

    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "service_update",
      entityType: "service",
      entityId: id,
      details: { title: updated.title, priceLabel: updated.priceLabel },
      ipAddress: getClientIp(request),
    });

    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath(`/services/${updated.slug}`);
    revalidatePath("/book-appointment");
    revalidatePath("/admin/services");
    return NextResponse.json({ service: updated });
  } catch (err) {
    console.error("PATCH /api/admin/services/[id] failed:", err);
    return NextResponse.json({ error: "Не вдалося оновити послугу." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: Params) {
  const guard = await requireAdminApi("services:write");
  if (guard.response) return guard.response;

  const { id } = await context.params;
  const removed = await getRepository().deleteService(id);
  if (!removed) {
    return NextResponse.json({ error: "Послугу не знайдено." }, { status: 404 });
  }

  await logAuditEvent({
    userId: guard.session.userId,
    userEmail: guard.session.email,
    userRole: guard.session.role,
    action: "service_delete",
    entityType: "service",
    entityId: id,
    details: { title: removed.title },
    ipAddress: getClientIp(request),
  });

  revalidatePath("/");
  revalidatePath("/services");
  revalidatePath("/book-appointment");
  return NextResponse.json({ ok: true });
}
