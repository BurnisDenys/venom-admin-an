import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { createBlogPostSchema } from "@/lib/validation";

export async function GET() {
  const guard = await requireAdminApi("blog:read");
  if (guard.response) return guard.response;

  const repo = getRepository();
  const [posts, subscribers] = await Promise.all([
    repo.listBlogPosts({ publishedOnly: false }),
    repo.listSubscribers(),
  ]);

  return NextResponse.json({ posts, subscriberCount: subscribers.length });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("blog:write");
  if (guard.response) return guard.response;

  try {
    const body = await request.json();
    const parsed = createBlogPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні дані статті." },
        { status: 400 }
      );
    }

    const post = await getRepository().createBlogPost(parsed.data);
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${post.slug}`);
    return NextResponse.json({ post }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/blog failed:", err);
    return NextResponse.json({ error: "Не вдалося створити статтю." }, { status: 500 });
  }
}
