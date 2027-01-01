import { NextResponse } from "next/server";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { isSmtpConfigured } from "@/lib/mailer";
import type { LeadSource, LeadStatus } from "@/lib/types";
import { createLeadSchema, leadSourceSchema, leadStatusSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const guard = await requireAdminApi("leads:read");
  if (guard.response) return guard.response;

  const url = new URL(request.url);
  const rawStatus = url.searchParams.get("status");
  const rawSource = url.searchParams.get("source");
  const query = url.searchParams.get("q") ?? undefined;

  let status: LeadStatus | undefined;
  let source: LeadSource | undefined;

  if (rawStatus && rawStatus !== "all") {
    const parsed = leadStatusSchema.safeParse(rawStatus);
    if (parsed.success) status = parsed.data;
  }
  if (rawSource && rawSource !== "all") {
    const parsed = leadSourceSchema.safeParse(rawSource);
    if (parsed.success) source = parsed.data;
  }

  const leads = await getRepository().listLeads({ status, source, query });
  return NextResponse.json({ leads, smtpConfigured: isSmtpConfigured() });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("leads:write");
  if (guard.response) return guard.response;

  try {
    const body = await request.json();
    const parsed = createLeadSchema.safeParse({
      ...body,
      source: "manual_admin",
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні дані заявки." },
        { status: 400 }
      );
    }

    const lead = await getRepository().createLead({
      fullName: parsed.data.fullName ?? "",
      phone: parsed.data.phone ?? "",
      email: parsed.data.email || undefined,
      serviceId: parsed.data.serviceId || undefined,
      doctorId: parsed.data.doctorId || undefined,
      preferredDate: parsed.data.preferredDate || undefined,
      subject: parsed.data.subject || undefined,
      message: parsed.data.message || undefined,
      source: "manual_admin",
    });

    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "lead_create",
      entityType: "lead",
      entityId: lead.id,
      details: { fullName: lead.fullName, source: "manual_admin" },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ lead }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/leads failed:", err);
    return NextResponse.json({ error: "Не вдалося створити заявку." }, { status: 500 });
  }
}
