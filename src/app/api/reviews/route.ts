import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/audit";
import { getRepository } from "@/lib/db";
import { checkRateLimit, recordRateLimitFailure } from "@/lib/rate-limit";
import { createReviewSchema } from "@/lib/validation";

export async function GET() {
  try {
    const repo = getRepository();
    const reviews = await repo.listReviews({ status: "approved" });
    return NextResponse.json({ reviews });
  } catch (err) {
    console.error("GET /api/reviews failed:", err);
    return NextResponse.json({ error: "Не вдалося завантажити відгуки." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rateKey = `public-review:${ip ?? "unknown"}`;
  const limit = checkRateLimit(rateKey);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Забагато спроб. Будь ласка, зачекайте кілька хвилин." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createReviewSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? "Некоректні дані відгуку.";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return NextResponse.json({ ok: true, id: "received" }, { status: 201 });
    }

    recordRateLimitFailure(rateKey);

    const repo = getRepository();
    const review = await repo.createReview({
      authorName: parsed.data.authorName,
      serviceLabel: parsed.data.serviceLabel || undefined,
      rating: parsed.data.rating,
      quote: parsed.data.quote,
      status: "pending",
      source: "site_form",
    });

    revalidatePath("/admin/reviews");

    return NextResponse.json(
      {
        ok: true,
        review,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/reviews failed:", err);
    return NextResponse.json(
      { error: "Не вдалося зберегти відгук. Спробуйте пізніше." },
      { status: 500 }
    );
  }
}
