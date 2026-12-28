import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { deleteExpense } from "@/lib/calendar-store";

type Context = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, { params }: Context) {
  const guard = await requireAdminApi("leads:write");
  if (guard.response) return guard.response;

  const { id } = await params;
  const deleted = await deleteExpense(id);
  if (!deleted) {
    return NextResponse.json({ error: "Витрату не знайдено." }, { status: 404 });
  }
  revalidatePath("/admin/analytics");
  return NextResponse.json({ ok: true });
}
