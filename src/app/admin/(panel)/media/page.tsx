import { redirect } from "next/navigation";
import { SiteMediaManager } from "@/components/admin/SiteMediaManager";
import { getAdminSession } from "@/lib/auth";
import { getRepository } from "@/lib/db";
import { getDefaultRouteForRole, hasPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.role, "clinic:write")) {
    redirect(getDefaultRouteForRole(session.role));
  }

  const clinic = await getRepository().getClinic();
  return <SiteMediaManager initialSiteMedia={clinic.siteMedia} />;
}
