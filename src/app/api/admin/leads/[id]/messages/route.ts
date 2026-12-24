import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { appendLeadMessage, getLeadMessages } from "@/lib/tracking-store";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const guard = await requireAdminApi("leads:read");
  if (guard.response) return guard.response;

  const { id } = await params;
  const messages = await getLeadMessages(id);
  return NextResponse.json({ messages });
}

export async function POST(request: Request, { params }: Context) {
  const guard = await requireAdminApi("leads:write");
  if (guard.response) return guard.response;

  const { id } = await params;
  const lead = await getRepository().getLeadById(id);
  if (!lead) {
    return NextResponse.json({ error: "Заявку не знайдено." }, { status: 404 });
  }

  const body = (await request.json().catch(() => null)) as {
    body?: string;
    channel?: "web" | "email" | "phone" | "messenger" | "note";
  } | null;

  const text = body?.body?.trim();
  if (!text) {
    return NextResponse.json({ error: "Введіть текст повідомлення." }, { status: 400 });
  }

  const channel = body?.channel ?? "note";
  const messages = await appendLeadMessage(id, {
    sender: "admin",
    authorName: guard.session.fullName || guard.session.email,
    body: text.slice(0, 2000),
    channel,
  });

  if (lead.status === "new") {
    await getRepository().updateLead(id, { status: "contacted" });
  }

  return NextResponse.json({ messages });
}
