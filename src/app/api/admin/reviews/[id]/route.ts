import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { updateReviewSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi("reviews:write");
  if (guard.response) return guard.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateReviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні дані для оновлення." },
        { status: 400 }
      );
    }

    const repo = getRepository();
    const updated = await repo.updateReview(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Відгук не знайдено." }, { status: 404 });
    }

    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "review.update",
      entityType: "review",
      entityId: updated.id,
      details: parsed.data,
      ipAddress: getClientIp(request),
    });

    revalidatePath("/");
    revalidatePath("/admin/reviews");

    return NextResponse.json({ review: updated });
  } catch (err) {
    console.error("PATCH /api/admin/reviews/[id] failed:", err);
    return NextResponse.json({ error: "Не вдалося оновити відгук." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi("reviews:write");
  if (guard.response) return guard.response;

  try {
    const { id } = await context.params;
    const repo = getRepository();
    const deleted = await repo.deleteReview(id);
    if (!deleted) {
      return NextResponse.json({ error: "Відгук не знайдено." }, { status: 404 });
    }

    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "review.delete",
      entityType: "review",
      entityId: id,
      details: {},
      ipAddress: getClientIp(request),
    });

    revalidatePath("/");
    revalidatePath("/admin/reviews");

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/reviews/[id] failed:", err);
    return NextResponse.json({ error: "Не вдалося видалити відгук." }, { status: 500 });
  }
}
