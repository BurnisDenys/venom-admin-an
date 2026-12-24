import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { deleteUploadedImage } from "@/lib/uploads";
import { updateDoctorSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const guard = await requireAdminApi("doctors:read");
  if (guard.response) return guard.response;

  const { id } = await params;
  const doctor = await getRepository().getDoctorById(id);
  if (!doctor) {
    return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
  }
  return NextResponse.json({ doctor });
}

export async function PATCH(request: Request, { params }: Context) {
  const guard = await requireAdminApi("doctors:write");
  if (guard.response) return guard.response;

  const { id } = await params;
  try {
    const body = await request.json();
    const parsed = updateDoctorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid doctor update." },
        { status: 400 }
      );
    }

    const { portraitUrl: _ignoredPortraitUrl, ...safeUpdate } = parsed.data;
    void _ignoredPortraitUrl;
    const updated = await getRepository().updateDoctor(id, safeUpdate);
    if (!updated) {
      return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
    }
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/doctors");
    revalidatePath(`/doctors/${updated.slug}`);
    return NextResponse.json({ doctor: updated });
  } catch (err) {
    console.error("PATCH /api/admin/doctors/[id] failed:", err);
    return NextResponse.json({ error: "Could not update doctor." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const guard = await requireAdminApi("doctors:write");
  if (guard.response) return guard.response;

  const { id } = await params;
  const removed = await getRepository().deleteDoctor(id);
  if (!removed) {
    return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
  }

  await deleteUploadedImage(removed.portraitUrl);
  for (const cert of removed.certificates) {
    await deleteUploadedImage(cert.imageUrl);
  }
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/doctors");
  revalidatePath(`/doctors/${removed.slug}`);

  return NextResponse.json({ ok: true });
}
