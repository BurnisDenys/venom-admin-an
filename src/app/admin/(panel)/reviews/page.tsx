import { redirect } from "next/navigation";
import { ReviewsManager } from "@/components/admin/ReviewsManager";
import { getAdminSession } from "@/lib/auth";
import { getRepository } from "@/lib/db";
import { getDefaultRouteForRole, hasPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.role, "reviews:read")) {
    redirect(getDefaultRouteForRole(session.role));
  }

  const reviews = await getRepository().listReviews();

  return (
    <ReviewsManager
      initialReviews={reviews}
      canWrite={hasPermission(session.role, "reviews:write")}
    />
  );
}
