import { redirect } from "next/navigation";
import { DoctorsManager } from "@/components/admin/DoctorsManager";
import { getAdminSession } from "@/lib/auth";
import { getRepository } from "@/lib/db";
import { getDefaultRouteForRole, hasPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminDoctorsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; new?: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.role, "doctors:read")) {
    redirect(getDefaultRouteForRole(session.role));
  }

  const sp = await searchParams;
  const doctors = await getRepository().listDoctors({ includeInactive: true });
  const initialHealthFilter =
    sp.filter === "no-photo" || sp.filter === "no-certs" ? sp.filter : "all";

  return (
    <DoctorsManager
      initialDoctors={doctors}
      initialHealthFilter={initialHealthFilter}
      initialCreateOpen={sp.new === "1"}
    />
  );
}
