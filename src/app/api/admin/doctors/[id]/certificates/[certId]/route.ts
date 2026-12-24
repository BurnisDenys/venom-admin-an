import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { deleteUploadedImage } from "@/lib/uploads";

type Context = { params: Promise<{ id: string; certId: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const guard = await requireAdminApi("doctors:write");
  if (guard.response) return guard.response;

  const { id, certId } = await params;
  const repo = getRepository();
  const body = (await request.json().catch(() => ({}))) as {
    title?: string;
    issuer?: string;
    year?: number;
    description?: string;
    isPublic?: boolean;
    sortOrder?: number;
  };

  const updated = await repo.updateCertificate(id, certId, body);
  if (!updated) {
    return NextResponse.json({ error: "Сертифікат не знайдено." }, { status: 404 });
  }

  const doctor = await repo.getDoctorById(id);
  await logAuditEvent({
    userId: guard.session.userId,
    userEmail: guard.session.email,
    userRole: guard.session.role,
    action: "certificate_update",
    entityType: "doctor",
    entityId: id,
    details: { certId, title: updated.title, isPublic: updated.isPublic },
    ipAddress: getClientIp(request),
  });

  revalidatePath("/doctors");
  if (doctor?.slug) revalidatePath(`/doctors/${doctor.slug}`);
  return NextResponse.json({ certificate: updated });
}

export async function DELETE(request: Request, { params }: Context) {
  const guard = await requireAdminApi("doctors:write");
  if (guard.response) return guard.response;

  const { id, certId } = await params;
  const repo = getRepository();
  const doctor = await repo.getDoctorById(id);
  const removed = await repo.deleteCertificate(id, certId);
  if (!removed) {
    return NextResponse.json({ error: "Сертифікат не знайдено." }, { status: 404 });
  }

  await deleteUploadedImage(removed.imageUrl);
  await logAuditEvent({
    userId: guard.session.userId,
    userEmail: guard.session.email,
    userRole: guard.session.role,
    action: "certificate_delete",
    entityType: "doctor",
    entityId: id,
    details: { title: removed.title },
    ipAddress: getClientIp(request),
  });

  revalidatePath("/doctors");
  if (doctor?.slug) revalidatePath(`/doctors/${doctor.slug}`);
  return NextResponse.json({ ok: true });
}
