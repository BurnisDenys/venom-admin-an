import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { sendLeadNotificationEmail } from "@/lib/mailer";
import { appendLeadMessage, getLeadMessages } from "@/lib/tracking-store";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const leadId = searchParams.get("leadId")?.trim();
  if (!leadId) {
    return NextResponse.json({ error: "leadId is required" }, { status: 400 });
  }

  const lead = await getRepository().getLeadById(leadId);
  if (!lead) {
    return NextResponse.json({ messages: [] });
  }

  const all = await getLeadMessages(leadId);
  // Hide internal admin notes from public chat widget
  const publicMessages = all.filter((m) => m.channel !== "note");
  return NextResponse.json({
    messages: publicMessages,
    hasContact: Boolean(
      (lead.phone && lead.phone !== "—") || (lead.email && lead.email.trim().length > 0)
    ),
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      leadId?: string;
      message?: string;
    } | null;

    const leadId = body?.leadId?.trim();
    const message = body?.message?.trim();
    if (!leadId || !message || message.length < 1 || message.length > 1500) {
      return NextResponse.json({ error: "Некоректне повідомлення." }, { status: 400 });
    }

    const repo = getRepository();
    const lead = await repo.getLeadById(leadId);
    if (!lead) {
      return NextResponse.json({ error: "Чат не знайдено." }, { status: 404 });
    }

    const created = await appendLeadMessage(leadId, {
      sender: "patient",
      authorName: lead.fullName || "Гість чату",
      body: message,
      channel: "web",
    });

    revalidatePath("/admin/leads");
    return NextResponse.json({ ok: true, message: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/leads/chat failed:", err);
    return NextResponse.json({ error: "Не вдалося надіслати повідомлення." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      leadId?: string;
      contact?: string;
      fullName?: string;
      subject?: string;
    } | null;

    const leadId = body?.leadId?.trim();
    const contact = body?.contact?.trim();
    const fullName = body?.fullName?.trim();
    const subject = body?.subject?.trim();

    if (!leadId || (!contact && !fullName && !subject)) {
      return NextResponse.json(
        { error: "Некоректні дані для оновлення." },
        { status: 400 }
      );
    }

    const repo = getRepository();
    const lead = await repo.getLeadById(leadId);
    if (!lead) {
      return NextResponse.json({ error: "Чат не знайдено." }, { status: 404 });
    }

    const patch: {
      phone?: string;
      email?: string;
      fullName?: string;
      subject?: string;
    } = {};

    const notes: string[] = [];
    if (contact && contact.length >= 3 && contact.length <= 160) {
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
      if (isEmail) patch.email = contact;
      else patch.phone = contact;
      notes.push(`Контакт: ${contact}`);
    }
    if (fullName && fullName.length >= 2 && fullName.length <= 120) {
      patch.fullName = fullName;
      notes.push(`Ім'я: ${fullName}`);
    }
    if (subject && subject.length >= 2 && subject.length <= 140) {
      patch.subject = subject;
      notes.push(`Послуга: ${subject}`);
    }

    const updated = await repo.updateLead(leadId, patch);

    if (notes.length > 0) {
      await appendLeadMessage(leadId, {
        sender: "patient",
        authorName: updated?.fullName || lead.fullName || "Гість чату",
        body: notes.join(" · "),
        channel: "web",
      });
    }

    if (contact && updated) {
      const clinic = await repo.getClinic();
      void sendLeadNotificationEmail(updated, clinic).catch(() => undefined);
    }

    revalidatePath("/admin/leads");
    return NextResponse.json({ ok: true, lead: updated });
  } catch (err) {
    console.error("PATCH /api/leads/chat failed:", err);
    return NextResponse.json({ error: "Не вдалося зберегти дані." }, { status: 500 });
  }
}
