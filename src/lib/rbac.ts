import type { AdminRole } from "@/lib/types";

export type AdminPermission =
  | "analytics:read"
  | "leads:read"
  | "leads:pii"
  | "leads:write"
  | "doctors:read"
  | "doctors:write"
  | "blog:read"
  | "blog:write"
  | "reviews:read"
  | "reviews:write"
  | "services:read"
  | "services:write"
  | "clinic:write"
  | "users:manage"
  | "audit:read";

const ROLE_PERMISSIONS: Record<AdminRole, ReadonlySet<AdminPermission>> = {
  super_admin: new Set<AdminPermission>([
    "analytics:read",
    "leads:read",
    "leads:pii",
    "leads:write",
    "doctors:read",
    "doctors:write",
    "blog:read",
    "blog:write",
    "reviews:read",
    "reviews:write",
    "services:read",
    "services:write",
    "clinic:write",
    "users:manage",
    "audit:read",
  ]),
  content_manager: new Set<AdminPermission>([
    "analytics:read",
    "doctors:read",
    "doctors:write",
    "blog:read",
    "blog:write",
    "reviews:read",
    "reviews:write",
    "services:read",
    "services:write",
  ]),
  analyst: new Set<AdminPermission>(["analytics:read"]),
  reception: new Set<AdminPermission>(["leads:read", "leads:pii", "leads:write"]),
};

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: "Власник / Головний адмін",
  content_manager: "Контент-менеджер",
  analyst: "Аналітик (тільки читання)",
  reception: "Рецепція",
};

export const ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  super_admin:
    "Повний доступ: користувачі, ролі, налаштування клініки, аналітика, лікарі, послуги, заявки та журнал дій.",
  content_manager:
    "Керування лікарями, фото, сертифікатами, блогом, послугами та цінами. Без доступу до персональних даних пацієнтів.",
  analyst:
    "Режим «тільки читання» для аналітики (кількість заявок, напрямки, конверсія) без телефонів та імен пацієнтів.",
  reception:
    "Доступ лише до розділу «Заявки»: обробка звернень пацієнтів, зміна статусів і нотатки.",
};

export function hasPermission(role: AdminRole, permission: AdminPermission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function getDefaultRouteForRole(role: AdminRole): string {
  if (role === "reception") return "/admin/leads";
  return "/admin";
}
