import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/audit";
import { getRepository } from "@/lib/db";
import { sendLeadNotificationEmail } from "@/lib/mailer";
import { checkRateLimit, recordRateLimitFailure } from "@/lib/rate-limit";
import { appendLeadMessage, getAutoReplySettings } from "@/lib/tracking-store";
import { createLeadSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rateKey = `public-lead:${ip ?? "unknown"}`;
  const limit = checkRateLimit(rateKey);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Забагато запитів. Будь ласка, зачекайте кілька хвилин або зателефонуйте нам." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createLeadSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? "Некоректні дані заявки.";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    // Silent drop for bots filling the hidden honeypot field.
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return NextResponse.json({ ok: true, id: "received" }, { status: 201 });
    }

    recordRateLimitFailure(rateKey);

    const repo = getRepository();
    const isQuickChat = parsed.data.source === "floating_drawer";
    const resolvedFullName =
      parsed.data.fullName?.trim() || (isQuickChat ? "Гість чату" : "Пацієнт");
    const resolvedPhone = parsed.data.phone?.trim() || "—";

    const [lead, clinic] = await Promise.all([
      repo.createLead({
        fullName: resolvedFullName,
        phone: resolvedPhone,
        email: parsed.data.email || undefined,
        serviceId: parsed.data.serviceId || undefined,
        doctorId: parsed.data.doctorId || undefined,
        preferredDate: parsed.data.preferredDate || undefined,
        subject: parsed.data.subject || (isQuickChat ? "Швидкий чат" : undefined),
        message: parsed.data.message || undefined,
        source: parsed.data.source,
      }),
      repo.getClinic(),
    ]);

    const [mailResult, autoReply] = await Promise.all([
      sendLeadNotificationEmail(lead, clinic),
      getAutoReplySettings(),
    ]);

    if (lead.message?.trim() || lead.subject?.trim()) {
      await appendLeadMessage(lead.id, {
        sender: "patient",
        authorName: lead.fullName,
        body: lead.message?.trim() || lead.subject?.trim() || "Нова заявка з сайту",
        channel: "web",
      });
    }

    if (autoReply.enabled) {
      await appendLeadMessage(lead.id, {
        sender: "auto",
        authorName: "Автовідповідь VenOM",
        body: autoReply.message,
        channel: lead.email && autoReply.sendEmail ? "email" : "web",
      });
    }

    revalidatePath("/admin");
    revalidatePath("/admin/leads");

    return NextResponse.json(
      {
        ok: true,
        id: lead.id,
        emailSent: mailResult.sent,
        autoReplyMessage: autoReply.enabled ? autoReply.message : undefined,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/leads failed:", err);
    return NextResponse.json(
      { error: "Не вдалося зберегти заявку. Будь ласка, зателефонуйте нам напряму." },
      { status: 500 }
    );
  }
}
