import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { deleteUploadedImage, saveUploadedImage } from "@/lib/uploads";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
  const guard = await requireAdminApi("blog:write");
  if (guard.response) return guard.response;

  const { id } = await params;
  const repo = getRepository();
  const existing = await repo.getBlogPostById(id);
  if (!existing) {
    return NextResponse.json({ error: "Статтю не знайдено." }, { status: 404 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Оберіть файл зображення." }, { status: 400 });
    }

    const coverImageUrl = await saveUploadedImage(file, "blog");
    const updated = await repo.updateBlogPost(id, { coverImageUrl });

    if (existing.coverImageUrl?.startsWith("/uploads/")) {
      await deleteUploadedImage(existing.coverImageUrl);
    }

    revalidatePath("/");
    revalidatePath("/blog");
    if (updated?.slug) revalidatePath(`/blog/${updated.slug}`);
    return NextResponse.json({ post: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Не вдалося завантажити обкладинку." },
      { status: 400 }
    );
  }
}
