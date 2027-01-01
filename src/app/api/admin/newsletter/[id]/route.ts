import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi("blog:write");
  if (guard.response) return guard.response;

  try {
    const { id } = await context.params;
    const deleted = await getRepository().deleteSubscriber(id);
    if (!deleted) {
      return NextResponse.json({ error: "Підписника не знайдено." }, { status: 404 });
    }

    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "newsletter.delete_subscriber",
      entityType: "newsletter",
      entityId: id,
      details: {},
      ipAddress: getClientIp(request),
    });

    revalidatePath("/admin/blog");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/newsletter/[id] failed:", err);
    return NextResponse.json({ error: "Не вдалося видалити підписника." }, { status: 500 });
  }
}
