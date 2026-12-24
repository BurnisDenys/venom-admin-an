import { NextResponse } from "next/server";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { updateLeadSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const guard = await requireAdminApi("leads:write");
  if (guard.response) return guard.response;

  const { id } = await params;
  try {
    const body = await request.json();
    const parsed = updateLeadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректне оновлення заявки." },
        { status: 400 }
      );
    }

    const lead = await getRepository().updateLead(id, parsed.data);
    if (!lead) {
      return NextResponse.json({ error: "Заявку не знайдено." }, { status: 404 });
    }
    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "lead_update",
      entityType: "lead",
      entityId: id,
      details: { status: lead.status },
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ lead });
  } catch (err) {
    console.error("PATCH /api/admin/leads/[id] failed:", err);
    return NextResponse.json({ error: "Не вдалося оновити заявку." }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const guard = await requireAdminApi("leads:write");
  if (guard.response) return guard.response;

  const { id } = await params;
  const deleted = await getRepository().deleteLead(id);
  if (!deleted) {
    return NextResponse.json({ error: "Заявку не знайдено." }, { status: 404 });
  }
  await logAuditEvent({
    userId: guard.session.userId,
    userEmail: guard.session.email,
    userRole: guard.session.role,
    action: "lead_delete",
    entityType: "lead",
    entityId: id,
    ipAddress: getClientIp(request),
  });
  return NextResponse.json({ ok: true });
}
