import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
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
    } | null;

    const leadId = body?.leadId?.trim();
    const contact = body?.contact?.trim();
    if (!leadId || !contact || contact.length < 3 || contact.length > 160) {
      return NextResponse.json(
        { error: "Введіть коректний телефон, email або Telegram." },
        { status: 400 }
      );
    }

    const repo = getRepository();
    const lead = await repo.getLeadById(leadId);
    if (!lead) {
      return NextResponse.json({ error: "Чат не знайдено." }, { status: 404 });
    }

    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const updated = await repo.updateLead(leadId, {
      ...(isEmail ? { email: contact } : { phone: contact }),
    });

    await appendLeadMessage(leadId, {
      sender: "patient",
      authorName: lead.fullName || "Гість чату",
      body: `Контакт для зворотного зв'язку: ${contact}`,
      channel: "web",
    });

    revalidatePath("/admin/leads");
    return NextResponse.json({ ok: true, lead: updated });
  } catch (err) {
    console.error("PATCH /api/leads/chat failed:", err);
    return NextResponse.json({ error: "Не вдалося зберегти контакт." }, { status: 500 });
  }
}
