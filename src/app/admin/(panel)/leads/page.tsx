import { redirect } from "next/navigation";
import { LeadsManager } from "@/components/admin/LeadsManager";
import { listAuditLogs } from "@/lib/audit";
import { getAdminSession } from "@/lib/auth";
import { getRepository } from "@/lib/db";
import { getDefaultRouteForRole, hasPermission } from "@/lib/rbac";
import type { LeadStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; leadId?: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.role, "leads:read")) {
    redirect(getDefaultRouteForRole(session.role));
  }

  const sp = await searchParams;
  const repo = getRepository();
  const [leads, { services }, doctors, auditLogs] = await Promise.all([
    repo.listLeads(),
    repo.getServices(),
    repo.listDoctors({ includeInactive: false }),
    listAuditLogs({ limit: 150 }).catch(() => []),
  ]);

  const validStatuses = new Set<LeadStatus>(["new", "contacted", "scheduled", "completed", "archived"]);
  const initialStatus =
    sp.status && validStatuses.has(sp.status as LeadStatus)
      ? (sp.status as LeadStatus)
      : "all";

  return (
    <LeadsManager
      initialLeads={leads}
      services={services}
      doctors={doctors}
      initialAuditLogs={auditLogs}
      initialStatusFilter={initialStatus}
      initialLeadId={sp.leadId ?? null}
    />
  );
}
