import { redirect } from "next/navigation";
import { AnalyticsDashboard } from "@/components/admin/AnalyticsDashboard";
import { getAdminSession } from "@/lib/auth";
import { getRepository } from "@/lib/db";
import { getDefaultRouteForRole, hasPermission } from "@/lib/rbac";
import { computeSiteTrafficAnalytics } from "@/lib/site-analytics";
import { listSiteEvents } from "@/lib/tracking-store";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.role, "analytics:read")) {
    redirect(getDefaultRouteForRole(session.role));
  }

  const repo = getRepository();
  const [analytics, recentLeads, doctors, allPosts, events] = await Promise.all([
    repo.getAnalytics(14),
    repo.listLeads(),
    repo.listDoctors({ includeInactive: true }),
    repo.listBlogPosts({ publishedOnly: false }),
    listSiteEvents(28),
  ]);

  const initialTraffic = computeSiteTrafficAnalytics(events, 14);

  const dataHealth = {
    doctorsWithoutPhoto: doctors.filter((d) => !d.portraitUrl).length,
    doctorsWithoutCerts: doctors.filter((d) => d.certificates.length === 0).length,
    draftBlogPosts: allPosts.filter((p) => !p.published).length,
  };

  const oneHourAgo = Date.now() - 60 * 60 * 1000;
  const slaLeads = recentLeads.filter(
    (lead) => lead.status === "new" && new Date(lead.createdAt).getTime() <= oneHourAgo
  );

  return (
    <AnalyticsDashboard
      initialAnalytics={analytics}
      initialTraffic={initialTraffic}
      recentLeads={recentLeads}
      slaLeads={slaLeads}
      dataHealth={dataHealth}
      canViewLeads={hasPermission(session.role, "leads:read")}
      canViewPii={hasPermission(session.role, "leads:pii")}
      canWriteDoctors={hasPermission(session.role, "doctors:write")}
      canWriteBlog={hasPermission(session.role, "blog:write")}
      canManageClinic={hasPermission(session.role, "clinic:write")}
    />
  );
}
