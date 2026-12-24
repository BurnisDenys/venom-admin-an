import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db";

type Context = { params: Promise<{ slug: string }> };

export async function GET(request: Request, { params }: Context) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);
    const limitParam = Number.parseInt(searchParams.get("recommendations") ?? "3", 10);
    const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 6) : 3;

    const repo = getRepository();
    const post = await repo.getBlogPostBySlug(slug);
    if (!post) {
      return NextResponse.json({ error: "Статтю не знайдено." }, { status: 404 });
    }

    const recommended = await repo.getRecommendedBlogPosts(slug, limit);
    return NextResponse.json({ post, recommended });
  } catch (err) {
    console.error("GET /api/blog/[slug] failed:", err);
    return NextResponse.json({ error: "Не вдалося завантажити статтю." }, { status: 500 });
  }
}
