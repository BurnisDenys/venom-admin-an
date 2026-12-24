import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { hasPermission } from "@/lib/rbac";

export type AdminSearchHit = {
  kind: "doctor" | "post" | "service" | "lead" | "section";
  id: string;
  title: string;
  subtitle: string;
  href: string;
};

const ADMIN_SECTIONS = [
  { id: "sec-analytics", title: "Аналітика", subtitle: "Статистика заявок та конверсія", href: "/admin", perm: "analytics:read" as const },
  { id: "sec-leads", title: "Заявки пацієнтів", subtitle: "Обробка записів, статуси та нотатки", href: "/admin/leads", perm: "leads:read" as const },
  { id: "sec-doctors", title: "Лікарі та сертифікати", subtitle: "Профілі спеціалістів, фото, дипломи", href: "/admin/doctors", perm: "doctors:read" as const },
  { id: "sec-services", title: "Послуги та ціни", subtitle: "Прайс-лист і напрямки клініки", href: "/admin/services", perm: "services:read" as const },
  { id: "sec-blog", title: "Блог та оновлення", subtitle: "Статті, новини та поради пацієнтам", href: "/admin/blog", perm: "blog:read" as const },
  { id: "sec-users", title: "Користувачі та ролі", subtitle: "Доступи, аудит, налаштування", href: "/admin/users", perm: "users:manage" as const },
  { id: "sec-security", title: "Безпека та 2FA", subtitle: "Двофакторна перевірка, резервні коди, сесії", href: "/admin/security", perm: null },
];

export async function GET(request: Request) {
  const guard = await requireAdminApi();
  if (guard.response) return guard.response;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const repo = getRepository();
  const role = guard.session.role;
  const results: AdminSearchHit[] = [];

  for (const sec of ADMIN_SECTIONS) {
    if (
      (sec.perm === null || hasPermission(role, sec.perm)) &&
      (sec.title.toLowerCase().includes(q) || sec.subtitle.toLowerCase().includes(q))
    ) {
      results.push({
        kind: "section",
        id: sec.id,
        title: sec.title,
        subtitle: sec.subtitle,
        href: sec.href,
      });
    }
  }

  if (hasPermission(role, "doctors:read")) {
    const doctors = await repo.listDoctors({ includeInactive: true });
    for (const d of doctors) {
      if (
        d.fullName.toLowerCase().includes(q) ||
        d.shortRole.toLowerCase().includes(q) ||
        d.specialtyBadge.toLowerCase().includes(q) ||
        d.focus.toLowerCase().includes(q)
      ) {
        results.push({
          kind: "doctor",
          id: d.id,
          title: d.fullName,
          subtitle: `${d.shortRole} · ${d.specialtyBadge}`,
          href: `/admin/doctors?q=${encodeURIComponent(d.fullName)}`,
        });
      }
      if (results.length >= 16) break;
    }
  }

  if (hasPermission(role, "blog:read")) {
    const posts = await repo.listBlogPosts({ query: q, limit: 5 });
    for (const p of posts) {
      results.push({
        kind: "post",
        id: p.id,
        title: p.title,
        subtitle: `${p.category} · ${p.published ? "Опубліковано" : "Чернетка"}`,
        href: `/admin/blog`,
      });
    }
  }

  if (hasPermission(role, "services:read")) {
    const { services } = await repo.getServices();
    for (const s of services) {
      if (s.title.toLowerCase().includes(q) || s.note.toLowerCase().includes(q)) {
        results.push({
          kind: "service",
          id: s.id,
          title: s.title,
          subtitle: s.priceLabel,
          href: `/admin/services?q=${encodeURIComponent(s.title)}`,
        });
      }
    }
  }

  if (hasPermission(role, "leads:read") && hasPermission(role, "leads:pii")) {
    const leads = await repo.listLeads({ query: q });
    for (const l of leads.slice(0, 5)) {
      results.push({
        kind: "lead",
        id: l.id,
        title: l.fullName,
        subtitle: `${l.phone}${l.serviceName ? ` · ${l.serviceName}` : ""}`,
        href: `/admin/leads?q=${encodeURIComponent(l.fullName)}`,
      });
    }
  }

  return NextResponse.json({ results: results.slice(0, 15) });
}
