import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { isSmtpConfigured, sendNewsletterBroadcastEmail } from "@/lib/mailer";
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
    const notifySubscribers = Boolean((body as { notifySubscribers?: unknown })?.notifySubscribers);
    const parsed = createBlogPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні дані статті." },
        { status: 400 }
      );
    }

    const repo = getRepository();
    const post = await repo.createBlogPost(parsed.data);

    let notifiedCount = 0;
    if (notifySubscribers && post.published && isSmtpConfigured()) {
      const [subscribers, clinic] = await Promise.all([repo.listSubscribers(), repo.getClinic()]);
      if (subscribers.length > 0) {
        const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://venom-an-2-0.onrender.com").replace(/\/$/, "");
        const res = await sendNewsletterBroadcastEmail(
          subscribers.map((s) => s.email),
          `Нова стаття у блозі ${clinic.shortName}: ${post.title}`,
          `${post.excerpt}\n\nЧитати повністю: ${siteUrl}/blog/${post.slug}`,
          clinic
        );
        notifiedCount = res.sentCount;
      }
    }

    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${post.slug}`);
    return NextResponse.json({ post, notifiedCount }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/blog failed:", err);
    return NextResponse.json({ error: "Не вдалося створити статтю." }, { status: 500 });
  }
}
