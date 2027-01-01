import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import type { ReviewSource, ReviewStatus } from "@/lib/types";
import { adminCreateReviewSchema, reviewSourceSchema, reviewStatusSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const guard = await requireAdminApi("reviews:read");
  if (guard.response) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const rawStatus = searchParams.get("status");
    const rawRating = searchParams.get("rating");
    const rawSource = searchParams.get("source");
    const query = searchParams.get("query") ?? undefined;

    const status: ReviewStatus | undefined =
      rawStatus && reviewStatusSchema.safeParse(rawStatus).success
        ? (rawStatus as ReviewStatus)
        : undefined;
    const source: ReviewSource | undefined =
      rawSource && reviewSourceSchema.safeParse(rawSource).success
        ? (rawSource as ReviewSource)
        : undefined;
    const ratingNum = rawRating ? Number(rawRating) : undefined;
    const rating =
      ratingNum && Number.isInteger(ratingNum) && ratingNum >= 1 && ratingNum <= 5
        ? ratingNum
        : undefined;

    const repo = getRepository();
    const reviews = await repo.listReviews({ status, rating, source, query });
    return NextResponse.json({ reviews });
  } catch (err) {
    console.error("GET /api/admin/reviews failed:", err);
    return NextResponse.json({ error: "Не вдалося завантажити відгуки." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("reviews:write");
  if (guard.response) return guard.response;

  try {
    const body = await request.json();
    const parsed = adminCreateReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні дані відгуку." },
        { status: 400 }
      );
    }

    const repo = getRepository();
    const review = await repo.createReview({
      authorName: parsed.data.authorName,
      serviceLabel: parsed.data.serviceLabel || undefined,
      rating: parsed.data.rating,
      quote: parsed.data.quote,
      googleMapsUrl: parsed.data.googleMapsUrl || undefined,
      avatarUrl: parsed.data.avatarUrl || undefined,
      avatarBg: parsed.data.avatarBg || undefined,
      status: parsed.data.status,
      source: parsed.data.source,
    });

    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "review.create",
      entityType: "review",
      entityId: review.id,
      details: { authorName: review.authorName, status: review.status, rating: review.rating },
      ipAddress: getClientIp(request),
    });

    revalidatePath("/");
    revalidatePath("/admin/reviews");

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/reviews failed:", err);
    return NextResponse.json({ error: "Не вдалося створити відгук." }, { status: 500 });
  }
}
