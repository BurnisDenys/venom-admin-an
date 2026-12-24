import { redirect } from "next/navigation";
import { DetailedAnalyticsView } from "@/components/admin/DetailedAnalyticsView";
import { getAdminSession } from "@/lib/auth";
import { getRepository } from "@/lib/db";
import { getDefaultRouteForRole, hasPermission } from "@/lib/rbac";
import { computeSiteTrafficAnalytics } from "@/lib/site-analytics";
import { listSiteEvents } from "@/lib/tracking-store";

export const dynamic = "force-dynamic";

export default async function AdminDetailedAnalyticsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.role, "analytics:read")) {
    redirect(getDefaultRouteForRole(session.role));
  }

  const repo = getRepository();
  const [analytics, events] = await Promise.all([
    repo.getAnalytics(14),
    listSiteEvents(28),
  ]);

  const traffic = computeSiteTrafficAnalytics(events, 14);

  return <DetailedAnalyticsView initialAnalytics={analytics} initialTraffic={traffic} />;
}
