import { redirect } from "next/navigation";
import { SiteOverviewManager, type SiteSeoCheck } from "@/components/admin/SiteOverviewManager";
import { getAdminSession } from "@/lib/auth";
import { getRepository } from "@/lib/db";
import { getDefaultRouteForRole, hasPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminSiteOverviewPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (!hasPermission(session.role, "analytics:read")) {
    redirect(getDefaultRouteForRole(session.role));
  }

  const repo = getRepository();
  const [clinic, doctors, { services }, posts] = await Promise.all([
    repo.getClinic(),
    repo.listDoctors({ includeInactive: true }),
    repo.getServices(),
    repo.listBlogPosts({ publishedOnly: false }),
  ]);

  const docsWithoutPhoto = doctors.filter((d) => !d.portraitUrl).length;
  const draftPosts = posts.filter((p) => !p.published).length;

  const seoChecks: SiteSeoCheck[] = [
    {
      id: "seo-title",
      label: "SEO-заголовок головної сторінки",
      status: clinic.seoTitle?.trim() ? "done" : "issue",
      href: "/admin/clinic",
      detail: clinic.seoTitle?.trim()
        ? `Встановлено (${clinic.seoTitle.trim().length} символів)`
        : "Додайте SEO-заголовок у налаштуваннях клініки",
    },
    {
      id: "seo-desc",
      label: "Мета-опис (Meta Description)",
      status: clinic.seoDescription?.trim() ? "done" : "issue",
      href: "/admin/clinic",
      detail: clinic.seoDescription?.trim()
        ? `Встановлено (${clinic.seoDescription.trim().length} символів)`
        : "Додайте мета-опис для кращого сніпету в Google",
    },
    {
      id: "seo-keywords",
      label: "Ключові слова та індексація (robots / sitemap)",
      status: clinic.seoRobotsIndex === false ? "issue" : clinic.seoKeywords?.trim() ? "done" : "recommendation",
      href: "/admin/clinic",
      detail:
        clinic.seoRobotsIndex === false
          ? "Індексацію вимкнено (noindex) в налаштуваннях клініки"
          : clinic.seoKeywords?.trim()
            ? "Індексація увімкнена, ключові слова налаштовано"
            : "Індексація увімкнена; додайте ключові слова для кращого ранжування",
    },
    {
      id: "doctors-photos",
      label: "Фотографії профілів лікарів",
      status: docsWithoutPhoto === 0 ? "done" : "recommendation",
      href: "/admin/doctors",
      detail:
        docsWithoutPhoto === 0
          ? "Усі лікарі мають власне фото"
          : `${docsWithoutPhoto} лікарів без завантаженого фото`,
    },
    {
      id: "services-active",
      label: "Активні послуги та ціни",
      status: services.some((s) => s.active !== false) ? "done" : "issue",
      href: "/admin/services",
      detail: `Активних послуг: ${services.filter((s) => s.active !== false).length}`,
    },
    {
      id: "blog-published",
      label: "Публікації у блозі",
      status: draftPosts === 0 ? "done" : "recommendation",
      href: "/admin/blog",
      detail:
        draftPosts === 0
          ? `Усі статті опубліковано (${posts.length})`
          : `Є чернетки статей (${draftPosts}), які очікують публікації`,
    },
  ];

  return (
    <SiteOverviewManager
      seoChecks={seoChecks}
      canManageClinic={hasPermission(session.role, "clinic:write")}
    />
  );
}
