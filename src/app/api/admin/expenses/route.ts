import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth-guard";
import { createExpense, listExpenses } from "@/lib/calendar-store";

export const dynamic = "force-dynamic";

const createExpenseSchema = z.object({
  title: z.string().trim().min(2, "Введіть назву витрати.").max(160),
  category: z.enum(["materials", "rent", "utilities", "salary", "marketing", "other"]).default("other"),
  amountUah: z.coerce.number().min(1, "Введіть суму більше 0.").max(10_000_000),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Оберіть дату."),
});

export async function GET(request: Request) {
  const guard = await requireAdminApi("leads:read");
  if (guard.response) return guard.response;

  const url = new URL(request.url);
  const rawMonth = url.searchParams.get("month");
  const month = rawMonth && /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : undefined;
  const expenses = await listExpenses(month);
  return NextResponse.json({ expenses });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("leads:write");
  if (guard.response) return guard.response;

  try {
    const body = await request.json();
    const parsed = createExpenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні дані витрати." },
        { status: 400 }
      );
    }

    const expense = await createExpense(parsed.data);
    revalidatePath("/admin/analytics");
    return NextResponse.json({ expense }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/expenses failed:", err);
    return NextResponse.json({ error: "Не вдалося додати витрату." }, { status: 500 });
  }
}
