import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { deleteUploadedImage, saveUploadedImage } from "@/lib/uploads";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
  const guard = await requireAdminApi("doctors:write");
  if (guard.response) return guard.response;

  const { id } = await params;
  const repo = getRepository();
  const existing = await repo.getDoctorById(id);
  if (!existing) {
    return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
    }

    const portraitUrl = await saveUploadedImage(file, "doctors");
    const updated = await repo.updateDoctor(id, { portraitUrl });
    if (existing.portraitUrl) {
      await deleteUploadedImage(existing.portraitUrl);
    }

    revalidatePath("/");
    revalidatePath("/doctors");
    revalidatePath("/directions/[slug]", "page");
    if (updated?.slug) revalidatePath(`/doctors/${updated.slug}`);
    return NextResponse.json({ doctor: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to upload portrait." },
      { status: 400 }
    );
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const guard = await requireAdminApi("doctors:write");
  if (guard.response) return guard.response;

  const { id } = await params;
  const repo = getRepository();
  const existing = await repo.getDoctorById(id);
  if (!existing) {
    return NextResponse.json({ error: "Doctor not found." }, { status: 404 });
  }

  const updated = await repo.updateDoctor(id, { portraitUrl: null });
  if (existing.portraitUrl) {
    await deleteUploadedImage(existing.portraitUrl);
  }

  revalidatePath("/");
  revalidatePath("/doctors");
  if (updated?.slug) revalidatePath(`/doctors/${updated.slug}`);
  return NextResponse.json({ doctor: updated });
}
