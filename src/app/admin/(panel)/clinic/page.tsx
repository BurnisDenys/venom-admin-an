import { redirect } from "next/navigation";
import { ClinicSettingsManager } from "@/components/admin/ClinicSettingsManager";
import { getAdminSession } from "@/lib/auth";
import { getRepository } from "@/lib/db";
import { isSmtpConfigured } from "@/lib/mailer";
import { getDefaultRouteForRole, hasPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminClinicSettingsPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.role, "clinic:write")) {
    redirect(getDefaultRouteForRole(session.role));
  }

  const clinic = await getRepository().getClinic();
  return <ClinicSettingsManager initialClinic={clinic} smtpConfigured={isSmtpConfigured()} />;
}
