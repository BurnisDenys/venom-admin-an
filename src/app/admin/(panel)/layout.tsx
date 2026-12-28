import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/auth";
import { getRepository } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const repo = getRepository();
  const [clinic, leads, reviews, doctors, { services }, posts] = await Promise.all([
    repo.getClinic(),
    repo.listLeads().catch(() => []),
    repo.listReviews().catch(() => []),
    repo.listDoctors({ includeInactive: true }).catch(() => []),
    repo.getServices().catch(() => ({ categories: [], services: [] })),
    repo.listBlogPosts({ publishedOnly: false }).catch(() => []),
  ]);

  const newLeadItems = leads.filter((l) => l.status === "new");
  const newLeads = newLeadItems.length;
  const inWorkLeads = leads.filter((l) => l.status === "contacted").length;
  const pendingReviews = reviews.filter((r) => r.status === "pending").length;

  return (
    <AdminShell
      email={session.email}
      fullName={session.fullName}
      role={session.role}
      totpEnabled={session.totpEnabled}
      clinicShortName={clinic.shortName}
      initialNewLeads={newLeadItems}
      navBadges={{
        newLeads,
        inWorkLeads,
        pendingReviews,
        doctors: doctors.length,
        services: services.length,
        posts: posts.length,
      }}
    >
      {children}
    </AdminShell>
  );
}
