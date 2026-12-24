import { NextResponse } from "next/server";
import { BLOG_ALL_CATEGORY, BLOG_CATEGORY_VALUES } from "@/lib/blog-data";
import { getRepository } from "@/lib/db";
import type { BlogCategory } from "@/lib/types";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryParam = searchParams.get("category")?.trim();
    const query = searchParams.get("q")?.trim() || undefined;
    const featuredOnly = searchParams.get("featured") === "true";
    const limitParam = searchParams.get("limit");
    const parsedLimit = limitParam ? Number.parseInt(limitParam, 10) : undefined;
    const limit = parsedLimit && Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : undefined;

    const category =
      categoryParam &&
      categoryParam !== BLOG_ALL_CATEGORY &&
      BLOG_CATEGORY_VALUES.includes(categoryParam as BlogCategory)
        ? (categoryParam as BlogCategory)
        : undefined;

    const posts = await getRepository().listBlogPosts({
      publishedOnly: true,
      category,
      query,
      featuredOnly,
      limit,
    });

    return NextResponse.json({ posts, total: posts.length });
  } catch (err) {
    console.error("GET /api/blog failed:", err);
    return NextResponse.json({ error: "Не вдалося завантажити статті блогу." }, { status: 500 });
  }
}
