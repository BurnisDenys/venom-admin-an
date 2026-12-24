import { NextResponse } from "next/server";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";
import { deleteUploadedImage, saveUploadedImage, type UploadBucket } from "@/lib/uploads";

const ALLOWED_BUCKETS = new Set<UploadBucket>(["site", "services"]);

export async function POST(request: Request) {
  const guard = await requireAdminApi("clinic:write");
  if (guard.response) return guard.response;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Оберіть файл зображення." }, { status: 400 });
    }

    const bucketRaw = formData.get("bucket");
    const bucket: UploadBucket =
      typeof bucketRaw === "string" && ALLOWED_BUCKETS.has(bucketRaw as UploadBucket)
        ? (bucketRaw as UploadBucket)
        : "site";

    const previousUrl = formData.get("previousUrl");
    const url = await saveUploadedImage(file, bucket);

    if (typeof previousUrl === "string" && previousUrl.startsWith("/uploads/")) {
      await deleteUploadedImage(previousUrl);
    }

    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "media_upload",
      entityType: bucket,
      entityId: url,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Не вдалося завантажити зображення.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
