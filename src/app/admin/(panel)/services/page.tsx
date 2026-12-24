import { redirect } from "next/navigation";
import { ServicesManager } from "@/components/admin/ServicesManager";
import { getAdminSession } from "@/lib/auth";
import { getRepository } from "@/lib/db";
import { localizeServiceCategoryUk, localizeServiceUk } from "@/lib/home-uk";
import { getDefaultRouteForRole, hasPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.role, "services:read")) {
    redirect(getDefaultRouteForRole(session.role));
  }

  const { categories, services } = await getRepository().getServices();
  const localizedCategories = categories.map(localizeServiceCategoryUk);
  const localizedServices = services.map((s) => {
    const loc = localizeServiceUk(s);
    return {
      ...s,
      title: loc.title,
      note: loc.note,
      priceLabel: loc.priceLabel,
      prepNote: s.prepNote || loc.preparationNote,
    };
  });

  return (
    <ServicesManager
      initialCategories={localizedCategories}
      initialServices={localizedServices}
    />
  );
}
