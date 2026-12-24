import { NextResponse } from "next/server";
import { deleteAdminUser, findAdminUserById, updateAdminUser } from "@/lib/admin-users";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";
import { updateUserSchema } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Params) {
  const guard = await requireAdminApi("users:manage");
  if (guard.response) return guard.response;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні дані." },
        { status: 400 }
      );
    }

    if (id === guard.session.userId && parsed.data.active === false) {
      return NextResponse.json(
        { error: "Неможливо деактивувати власний обліковий запис." },
        { status: 400 }
      );
    }
    if (id === guard.session.userId && parsed.data.role && parsed.data.role !== "super_admin") {
      return NextResponse.json(
        { error: "Неможливо знизити власну роль головного адміністратора." },
        { status: 400 }
      );
    }

    const updated = await updateAdminUser(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Користувача не знайдено." }, { status: 404 });
    }

    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "user_update",
      entityType: "user",
      entityId: id,
      details: {
        role: updated.role,
        active: updated.active,
        reset2fa: Boolean(parsed.data.reset2fa),
      },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("PATCH /api/admin/users/[id] failed:", err);
    return NextResponse.json({ error: "Не вдалося оновити користувача." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: Params) {
  const guard = await requireAdminApi("users:manage");
  if (guard.response) return guard.response;

  const { id } = await context.params;
  if (id === guard.session.userId) {
    return NextResponse.json(
      { error: "Неможливо видалити власний обліковий запис." },
      { status: 400 }
    );
  }

  const target = await findAdminUserById(id);
  if (!target) {
    return NextResponse.json({ error: "Користувача не знайдено." }, { status: 404 });
  }

  await deleteAdminUser(id);
  await logAuditEvent({
    userId: guard.session.userId,
    userEmail: guard.session.email,
    userRole: guard.session.role,
    action: "user_delete",
    entityType: "user",
    entityId: id,
    details: { email: target.email },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ ok: true });
}
