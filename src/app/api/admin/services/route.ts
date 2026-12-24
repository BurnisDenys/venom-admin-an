import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { localizeServiceCategoryUk, localizeServiceUk } from "@/lib/home-uk";
import { createServiceSchema } from "@/lib/validation";

export async function GET() {
  const guard = await requireAdminApi("services:read");
  if (guard.response) return guard.response;

  const data = await getRepository().getServices();
  return NextResponse.json({
    categories: data.categories.map(localizeServiceCategoryUk),
    services: data.services.map((s) => {
      const loc = localizeServiceUk(s);
      return {
        ...s,
        title: loc.title,
        note: loc.note,
        priceLabel: loc.priceLabel,
        prepNote: s.prepNote || loc.preparationNote,
      };
    }),
  });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("services:write");
  if (guard.response) return guard.response;

  try {
    const body = await request.json();
    const parsed = createServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні дані послуги." },
        { status: 400 }
      );
    }

    const service = await getRepository().createService(parsed.data);
    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "service_create",
      entityType: "service",
      entityId: service.id,
      details: { title: service.title, priceLabel: service.priceLabel },
      ipAddress: getClientIp(request),
    });

    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath("/book-appointment");
    return NextResponse.json({ service }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/services failed:", err);
    return NextResponse.json({ error: "Не вдалося створити послугу." }, { status: 500 });
  }
}
