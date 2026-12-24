import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { deleteUploadedImage, saveUploadedImage } from "@/lib/uploads";
import { certificateMetaSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
  const guard = await requireAdminApi("doctors:write");
  if (guard.response) return guard.response;

  const { id } = await params;
  const repo = getRepository();
  const doctor = await repo.getDoctorById(id);
  if (!doctor) {
    return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
  }

  let savedUrl: string | null = null;
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please attach a certificate image." }, { status: 400 });
    }

    const parsedMeta = certificateMetaSchema.safeParse({
      title: formData.get("title"),
      issuer: formData.get("issuer"),
      year: formData.get("year"),
      description: formData.get("description") ?? "",
    });
    if (!parsedMeta.success) {
      return NextResponse.json(
        { error: parsedMeta.error.issues[0]?.message ?? "Invalid certificate details." },
        { status: 400 }
      );
    }

    savedUrl = await saveUploadedImage(file, "certificates");
    const certificate = await repo.addCertificate(id, {
      title: parsedMeta.data.title,
      issuer: parsedMeta.data.issuer,
      year: parsedMeta.data.year,
      description: parsedMeta.data.description || undefined,
      imageUrl: savedUrl,
    });

    if (!certificate) {
      await deleteUploadedImage(savedUrl);
      return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
    }

    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "certificate_add",
      entityType: "doctor",
      entityId: id,
      details: { title: certificate.title },
      ipAddress: getClientIp(request),
    });

    revalidatePath("/doctors");
    revalidatePath(`/doctors/${doctor.slug}`);
    return NextResponse.json({ certificate }, { status: 201 });
  } catch (err) {
    if (savedUrl) {
      await deleteUploadedImage(savedUrl);
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to upload certificate." },
      { status: 400 }
    );
  }
}
