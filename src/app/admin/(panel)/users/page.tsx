import { redirect } from "next/navigation";
import { UsersManager } from "@/components/admin/UsersManager";
import { listAdminUsers } from "@/lib/admin-users";
import { listAuditLogs } from "@/lib/audit";
import { getAdminSession } from "@/lib/auth";
import { getRepository } from "@/lib/db";
import { isPostgresConfigured } from "@/lib/db/pg-pool";
import { isSmtpConfigured } from "@/lib/mailer";
import { getDefaultRouteForRole, hasPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.role, "users:manage")) {
    redirect(getDefaultRouteForRole(session.role));
  }

  const postgresConnected = isPostgresConfigured();
  const [users, logs, clinic] = await Promise.all([
    listAdminUsers(),
    listAuditLogs({ limit: 100 }),
    getRepository().getClinic(),
  ]);

  return (
    <UsersManager
      currentUserId={session.userId}
      postgresConnected={postgresConnected}
      initialUsers={users}
      initialLogs={logs}
      initialClinic={clinic}
      smtpConfigured={isSmtpConfigured()}
    />
  );
}
