import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { isSmtpConfigured, sendTestNotificationEmail } from "@/lib/mailer";
import { updateClinicSchema } from "@/lib/validation";

export async function GET() {
  const guard = await requireAdminApi();
  if (guard.response) return guard.response;

  const clinic = await getRepository().getClinic();
  return NextResponse.json({ clinic, smtpConfigured: isSmtpConfigured() });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("clinic:write");
  if (guard.response) return guard.response;

  try {
    const body = (await request.json().catch(() => ({}))) as { toEmail?: string };
    const clinic = await getRepository().getClinic();
    const target = body.toEmail?.trim() || clinic.notifyEmail?.trim() || clinic.email;
    const result = await sendTestNotificationEmail(target, clinic);
    if (!result.sent) {
      return NextResponse.json(
        { error: result.reason || "Не вдалося надіслати тестовий лист." },
        { status: 400 }
      );
    }
    return NextResponse.json({ ok: true, to: target });
  } catch (err) {
    console.error("POST /api/admin/clinic failed:", err);
    return NextResponse.json({ error: "Помилка відправки тестового листа." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApi("clinic:write");
  if (guard.response) return guard.response;

  try {
    const body = await request.json();
    const parsed = updateClinicSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні налаштування клініки." },
        { status: 400 }
      );
    }

    const clinic = await getRepository().updateClinic(parsed.data);
    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "clinic_update",
      entityType: "clinic",
      entityId: "default",
      ipAddress: getClientIp(request),
    });

    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/services");
    revalidatePath("/doctors");
    revalidatePath("/blog");
    revalidatePath("/contact");
    revalidatePath("/directions/[slug]", "page");
    revalidatePath("/admin/media");
    revalidatePath("/admin/clinic");
    return NextResponse.json({ clinic });
  } catch (err) {
    console.error("PATCH /api/admin/clinic failed:", err);
    return NextResponse.json({ error: "Не вдалося оновити налаштування." }, { status: 500 });
  }
}
