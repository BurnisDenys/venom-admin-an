import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { deleteUploadedImage } from "@/lib/uploads";
import { updateBlogPostSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const guard = await requireAdminApi("blog:read");
  if (guard.response) return guard.response;

  const { id } = await params;
  const post = await getRepository().getBlogPostById(id);
  if (!post) {
    return NextResponse.json({ error: "Статтю не знайдено." }, { status: 404 });
  }
  return NextResponse.json({ post });
}

export async function PATCH(request: Request, { params }: Context) {
  const guard = await requireAdminApi("blog:write");
  if (guard.response) return guard.response;

  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = updateBlogPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні дані для оновлення." },
        { status: 400 }
      );
    }

    const updated = await getRepository().updateBlogPost(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Статтю не знайдено." }, { status: 404 });
    }
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${updated.slug}`);
    return NextResponse.json({ post: updated });
  } catch (err) {
    console.error("PATCH /api/admin/blog/[id] failed:", err);
    return NextResponse.json({ error: "Не вдалося оновити статтю." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const guard = await requireAdminApi("blog:write");
  if (guard.response) return guard.response;

  const { id } = await params;
  const removed = await getRepository().deleteBlogPost(id);
  if (!removed) {
    return NextResponse.json({ error: "Статтю не знайдено." }, { status: 404 });
  }

  if (removed.coverImageUrl?.startsWith("/uploads/")) {
    await deleteUploadedImage(removed.coverImageUrl);
  }
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath(`/blog/${removed.slug}`);
  return NextResponse.json({ ok: true, id: removed.id });
}
