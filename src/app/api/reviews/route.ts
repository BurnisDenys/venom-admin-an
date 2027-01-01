import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db";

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
