import { redirect } from "next/navigation";
import { DetailedAnalyticsView } from "@/components/admin/DetailedAnalyticsView";
import { FinanceAnalyticsSection } from "@/components/admin/FinanceAnalyticsSection";
import { getAdminSession } from "@/lib/auth";
import {
  enrichAppointmentsWithServicePrices,
  listAppointments,
  listExpenses,
} from "@/lib/calendar-store";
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

  const now = new Date();
  const initialMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const repo = getRepository();
  const [analytics, events, rawAppointments, expenses, { services }] = await Promise.all([
    repo.getAnalytics(14),
    listSiteEvents(28),
    listAppointments({ month: initialMonth }),
    listExpenses(initialMonth),
    repo.getServices(),
  ]);

  const appointments = enrichAppointmentsWithServicePrices(rawAppointments, services);
  const traffic = computeSiteTrafficAnalytics(events, 14);

  return (
    <div>
      <DetailedAnalyticsView initialAnalytics={analytics} initialTraffic={traffic} />
      <FinanceAnalyticsSection
        initialMonth={initialMonth}
        initialAppointments={appointments}
        initialExpenses={expenses}
      />
    </div>
  );
}
