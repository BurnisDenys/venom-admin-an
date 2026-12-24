import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { createDoctorSchema } from "@/lib/validation";

export async function GET() {
  const guard = await requireAdminApi("doctors:read");
  if (guard.response) return guard.response;

  const doctors = await getRepository().listDoctors({ includeInactive: true });
  return NextResponse.json({ doctors });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("doctors:write");
  if (guard.response) return guard.response;

  try {
    const body = await request.json();
    const parsed = createDoctorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid doctor details." },
        { status: 400 }
      );
    }

    const doctor = await getRepository().createDoctor({
      ...parsed.data,
      portraitUrl: null,
    });
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/doctors");
    revalidatePath(`/doctors/${doctor.slug}`);
    return NextResponse.json({ doctor }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/doctors failed:", err);
    return NextResponse.json({ error: "Could not create doctor." }, { status: 500 });
  }
}
