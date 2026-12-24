import { redirect } from "next/navigation";
import { BlogManager } from "@/components/admin/BlogManager";
import { getAdminSession } from "@/lib/auth";
import { getRepository } from "@/lib/db";
import { getDefaultRouteForRole, hasPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminBlogPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.role, "blog:read")) {
    redirect(getDefaultRouteForRole(session.role));
  }

  const repo = getRepository();
  const [posts, subscribers] = await Promise.all([
    repo.listBlogPosts({ publishedOnly: false }),
    repo.listSubscribers(),
  ]);

  return <BlogManager initialPosts={posts} initialSubscriberCount={subscribers.length} />;
}
