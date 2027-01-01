import { NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { sendNewsletterBroadcastEmail } from "@/lib/mailer";

const broadcastSchema = z.object({
  subject: z.string().trim().min(3, "Введіть тему листа (мінімум 3 символи).").max(180),
  message: z.string().trim().min(10, "Введіть текст розсилки (мінімум 10 символів).").max(5000),
});

export async function GET() {
  const guard = await requireAdminApi("blog:read");
  if (guard.response) return guard.response;

  const subscribers = await getRepository().listSubscribers();
  return NextResponse.json({ subscribers });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("blog:write");
  if (guard.response) return guard.response;

  try {
    const body = await request.json();
    const parsed = broadcastSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні дані розсилки." },
        { status: 400 }
      );
    }

    const repo = getRepository();
    const [subscribers, clinic] = await Promise.all([repo.listSubscribers(), repo.getClinic()]);

    if (subscribers.length === 0) {
      return NextResponse.json(
        { error: "Список підписників порожній. Немає кому надсилати розсилку." },
        { status: 400 }
      );
    }

    const recipients = subscribers.map((s) => s.email);
    const result = await sendNewsletterBroadcastEmail(
      recipients,
      parsed.data.subject,
      parsed.data.message,
      clinic
    );

    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "newsletter.broadcast",
      entityType: "newsletter",
      entityId: null,
      details: {
        subject: parsed.data.subject,
        totalSubscribers: recipients.length,
        sentCount: result.sentCount,
        failedCount: result.failedCount,
      },
      ipAddress: getClientIp(request),
    });

    if (result.sentCount === 0 && result.reason) {
      return NextResponse.json(
        { error: result.reason, ...result },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      totalSubscribers: recipients.length,
      ...result,
    });
  } catch (err) {
    console.error("POST /api/admin/newsletter failed:", err);
    return NextResponse.json({ error: "Не вдалося виконати розсилку." }, { status: 500 });
  }
}
