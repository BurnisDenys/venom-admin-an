import { redirect } from "next/navigation";
import { CalendarManager } from "@/components/admin/CalendarManager";
import { getAdminSession } from "@/lib/auth";
import { enrichAppointmentsWithServicePrices, listAppointments } from "@/lib/calendar-store";
import { getRepository } from "@/lib/db";
import { getGoogleCalendarStatus } from "@/lib/google-calendar";
import { getDefaultRouteForRole, hasPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminCalendarPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.role, "leads:read")) {
    redirect(getDefaultRouteForRole(session.role));
  }

  const now = new Date();
  const initialMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const repo = getRepository();

  const [rawAppointments, { services }, doctors] = await Promise.all([
    listAppointments({ month: initialMonth }),
    repo.getServices(),
    repo.listDoctors({ includeInactive: false }),
  ]);

  const appointments = enrichAppointmentsWithServicePrices(rawAppointments, services);

  return (
    <CalendarManager
      initialMonth={initialMonth}
      initialAppointments={appointments}
      initialGoogleStatus={getGoogleCalendarStatus()}
      services={services}
      doctors={doctors}
    />
  );
}
