"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  BriefcaseMedical,
  CalendarDays,
  Check,
  ExternalLink,
  FileText,
  Globe,
  Home,
  Image as ImageIcon,
  Inbox,
  LogOut,
  Menu,
  MessageSquareQuote,
  Search,
  Settings,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AdminSearchHit } from "@/app/api/admin/search/route";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ADMIN_TOAST_EVENT, showAdminToast, type AdminToastPayload } from "@/lib/admin-toast";
import { hasPermission, ROLE_LABELS, type AdminPermission } from "@/lib/rbac";
import type { AdminRole, Lead } from "@/lib/types";
import { cn } from "@/lib/utils";

type NavGroup = "Робота з пацієнтами" | "Контент сайту" | "Система та доступ";

type NavItem = {
  href: string;
  label: string;
  icon: typeof BarChart3;
  exact: boolean;
  permission: AdminPermission;
  group: NavGroup;
};

const NAV_GROUPS: NavGroup[] = ["Робота з пацієнтами", "Контент сайту", "Система та доступ"];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Головна", icon: Home, exact: true, permission: "analytics:read", group: "Робота з пацієнтами" },
  { href: "/admin/leads", label: "Вхідні", icon: Inbox, exact: false, permission: "leads:read", group: "Робота з пацієнтами" },
  { href: "/admin/calendar", label: "Календар", icon: CalendarDays, exact: false, permission: "leads:read", group: "Робота з пацієнтами" },
  { href: "/admin/analytics", label: "Аналітика", icon: BarChart3, exact: false, permission: "analytics:read", group: "Робота з пацієнтами" },
  { href: "/admin/reviews", label: "Відгуки", icon: MessageSquareQuote, exact: false, permission: "reviews:read", group: "Контент сайту" },
  {
    href: "/admin/doctors",
    label: "Лікарі та сертифікати",
    icon: Stethoscope,
    exact: false,
    permission: "doctors:read",
    group: "Контент сайту",
  },
  {
    href: "/admin/services",
    label: "Послуги та ціни",
    icon: BriefcaseMedical,
    exact: false,
    permission: "services:read",
    group: "Контент сайту",
  },
  {
    href: "/admin/blog",
    label: "Блог та оновлення",
    icon: FileText,
    exact: false,
    permission: "blog:read",
    group: "Контент сайту",
  },
  {
    href: "/admin/media",
    label: "Фото сайту",
    icon: ImageIcon,
    exact: false,
    permission: "clinic:write",
    group: "Контент сайту",
  },
  { href: "/admin/site", label: "Огляд сайту", icon: Globe, exact: false, permission: "analytics:read", group: "Контент сайту" },
  {
    href: "/admin/clinic",
    label: "Налаштування клініки",
    icon: Settings,
    exact: false,
    permission: "clinic:write",
    group: "Система та доступ",
  },
  {
    href: "/admin/users",
    label: "Користувачі та ролі",
    icon: Users,
    exact: false,
    permission: "users:manage",
    group: "Система та доступ",
  },
];

const KIND_LABELS: Record<AdminSearchHit["kind"], string> = {
  section: "Розділ",
  doctor: "Лікар",
  post: "Стаття",
  service: "Послуга",
  lead: "Заявка",
};

export type AdminNavBadges = {
  newLeads: number;
  inWorkLeads: number;
  pendingReviews: number;
  doctors: number;
  services: number;
  posts: number;
};

export function AdminShell({
  email,
  fullName,
  role,
  totpEnabled: initialTotpEnabled,
  clinicShortName = "ВенОм",
  initialNewLeads = [],
  navBadges,
  children,
}: {
  email: string;
  fullName: string;
  role: AdminRole;
  totpEnabled: boolean;
  clinicShortName?: string;
  initialNewLeads?: Lead[];
  navBadges?: AdminNavBadges;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Global search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchHits, setSearchHits] = useState<AdminSearchHit[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // 2FA Modal state
  const [totpEnabled, setTotpEnabled] = useState(initialTotpEnabled);
  const [twoFaOpen, setTwoFaOpen] = useState(false);
  const [twoFaLoading, setTwoFaLoading] = useState(false);
  const [twoFaQr, setTwoFaQr] = useState<string | null>(null);
  const [twoFaSecret, setTwoFaSecret] = useState<string | null>(null);
  const [twoFaCode, setTwoFaCode] = useState("");
  const [twoFaMsg, setTwoFaMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Notifications & Toast state
  const [notifOpen, setNotifOpen] = useState(false);
  const notifBoxRef = useRef<HTMLDivElement>(null);
  const [liveNewLeads, setLiveNewLeads] = useState<Lead[]>(initialNewLeads);
  const seenLeadIdsRef = useRef<Set<string>>(new Set(initialNewLeads.map((l) => l.id)));
  const [desktopNotifPerm, setDesktopNotifPerm] = useState<NotificationPermission | "unsupported">(
    "default"
  );
  const [toast, setToast] = useState<AdminToastPayload | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setLiveNewLeads(initialNewLeads);
    for (const l of initialNewLeads) {
      seenLeadIdsRef.current.add(l.id);
    }
  }, [initialNewLeads]);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setDesktopNotifPerm("unsupported");
      return;
    }
    setDesktopNotifPerm(Notification.permission);
  }, []);

  const requestDesktopNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setDesktopNotifPerm(perm);
      if (perm === "granted") {
        showAdminToast("Сповіщення на ноутбук увімкнено");
        new Notification(`Сповіщення увімкнено — ${clinicShortName}`, {
          body: "Ви будете миттєво отримувати сповіщення про нові заявки.",
        });
      }
    } catch {
      // ignore permission errors
    }
  };

  useEffect(() => {
    if (!hasPermission(role, "leads:read")) return;
    let active = true;

    const playChime = () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.26);
      } catch {
        // ignore audio errors
      }
    };

    const pollNewLeads = async () => {
      try {
        const res = await fetch("/api/admin/leads?status=new", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = (await res.json()) as { leads?: Lead[] };
        const fresh = data.leads ?? [];
        setLiveNewLeads(fresh);

        const newlyArrived = fresh.filter((l) => !seenLeadIdsRef.current.has(l.id));
        if (newlyArrived.length > 0) {
          for (const item of newlyArrived) {
            seenLeadIdsRef.current.add(item.id);
          }
          const latest = newlyArrived[0];
          const timeStr = new Intl.DateTimeFormat("uk-UA", {
            hour: "2-digit",
            minute: "2-digit",
          }).format(new Date(latest.createdAt));

          showAdminToast(`У вас нова заявка: ${latest.fullName} · ${timeStr}`);
          playChime();

          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            const serviceText = latest.serviceName || latest.subject || "Нове звернення";
            const phoneText =
              latest.phone && latest.phone !== "—" ? latest.phone : "Без номера";
            const notif = new Notification(`У вас нова заявка — ${clinicShortName}`, {
              body: `${latest.fullName} · ${serviceText}\n${phoneText} · ${timeStr}`,
              tag: `lead-${latest.id}`,
            });
            notif.onclick = () => {
              window.focus();
              router.push(`/admin/leads?leadId=${latest.id}`);
              notif.close();
            };
          }
        }
      } catch {
        // ignore polling errors
      }
    };

    const timer = window.setInterval(pollNewLeads, 8000);
    const onFocus = () => void pollNewLeads();
    window.addEventListener("focus", onFocus);

    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [role, clinicShortName, router]);

  useEffect(() => {
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<AdminToastPayload>).detail;
      if (!detail?.message) return;
      setToast(detail);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2800);
    };
    window.addEventListener(ADMIN_TOAST_EVENT, onToast);
    return () => {
      window.removeEventListener(ADMIN_TOAST_EVENT, onToast);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!notifOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (notifBoxRef.current && !notifBoxRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [notifOpen]);

  const visibleNav = ADMIN_NAV.filter((item) => hasPermission(role, item.permission));
  const newLeadsCount = liveNewLeads.length;
  const totalNotifications = newLeadsCount + (navBadges?.pendingReviews ?? 0);

  const isActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchHits([]);
      setSearching(false);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/admin/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = (await res.json()) as { results: AdminSearchHit[] };
          setSearchHits(data.results);
          setSearchOpen(true);
        }
      } finally {
        setSearching(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const openTwoFaModal = async () => {
    setTwoFaOpen(true);
    setTwoFaMsg(null);
    setTwoFaCode("");
    setTwoFaQr(null);
    setTwoFaSecret(null);
    if (!totpEnabled) {
      setTwoFaLoading(true);
      try {
        const res = await fetch("/api/admin/auth/2fa");
        const data = (await res.json()) as {
          enabled?: boolean;
          qrDataUrl?: string;
          secret?: string;
          error?: string;
        };
        if (!res.ok) {
          setTwoFaMsg({ type: "err", text: data.error || "Не вдалося підготувати 2FA." });
        } else if (data.qrDataUrl && data.secret) {
          setTwoFaQr(data.qrDataUrl);
          setTwoFaSecret(data.secret);
        }
      } finally {
        setTwoFaLoading(false);
      }
    }
  };

  const handleToggle2fa = async () => {
    setTwoFaLoading(true);
    setTwoFaMsg(null);
    try {
      const res = await fetch("/api/admin/auth/2fa", {
        method: totpEnabled ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          totpEnabled ? { code: twoFaCode } : { secret: twoFaSecret, code: twoFaCode }
        ),
      });
      const data = (await res.json()) as { ok?: boolean; enabled?: boolean; error?: string };
      if (!res.ok) {
        setTwoFaMsg({ type: "err", text: data.error || "Помилка підтвердження коду." });
        return;
      }
      setTotpEnabled(Boolean(data.enabled));
      setTwoFaCode("");
      setTwoFaMsg({
        type: "ok",
        text: data.enabled
          ? "Двофакторну перевірку (2FA) увімкнено!"
          : "Двофакторну перевірку (2FA) вимкнено.",
      });
    } finally {
      setTwoFaLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f9fafb] text-ink">
      {/* Mobile backdrop */}
      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Закрити меню"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-brand-navy/40 lg:hidden"
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[#e4e7ec] bg-white transition-transform duration-200 lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#e4e7ec] px-5">
          <Link
            href={hasPermission(role, "analytics:read") ? "/admin" : "/admin/leads"}
            className="group inline-flex items-center"
            onClick={() => setSidebarOpen(false)}
          >
            <BrandLogo showSubtext />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted lg:hidden"
            aria-label="Закрити навігацію"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto p-4" aria-label="Навігація адмін-панелі">
          {NAV_GROUPS.map((group) => {
            const groupItems = visibleNav.filter((item) => item.group === group);
            if (groupItems.length === 0) return null;
            return (
              <div key={group} className="space-y-1">
                <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted/80">
                  {group}
                </p>
                {groupItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href, item.exact);

                  let badgeNode: ReactNode = null;
                  if (navBadges || newLeadsCount > 0) {
                    if (item.href === "/admin/leads" && newLeadsCount > 0) {
                      badgeNode = (
                        <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
                          {newLeadsCount}
                        </span>
                      );
                    } else if (item.href === "/admin/reviews" && (navBadges?.pendingReviews ?? 0) > 0) {
                      badgeNode = (
                        <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-amber-950">
                          {navBadges?.pendingReviews}
                        </span>
                      );
                    }
                  }

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-brand-soft text-brand"
                          : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {badgeNode}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-[#e4e7ec] p-4">
          <Link
            href="/admin/security"
            onClick={() => setSidebarOpen(false)}
            className={cn(
              "flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors",
              isActive("/admin/security", false)
                ? "bg-brand-soft text-brand"
                : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
            )}
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
              <span>Безпека та 2FA</span>
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                totpEnabled
                  ? "bg-[#ecfdf3] text-[#027a48]"
                  : "bg-warning/15 text-[#b54708]"
              )}
            >
              {totpEnabled ? "Увімк." : "Вимк."}
            </span>
          </Link>

          <Link
            href="/"
            className="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-surface-muted hover:text-ink"
          >
            <span>Відкрити сайт</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-danger hover:bg-danger/10 disabled:opacity-50"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{loggingOut ? "Вихід..." : "Вийти"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#e4e7ec] bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#e4e7ec] text-ink hover:bg-surface-muted"
              aria-label="Відкрити меню"
            >
              <Menu className="h-4 w-4" />
            </button>
            <BrandLogo showWordmark={false} size="sm" />
          </div>

          {/* Global Search */}
          <div ref={searchBoxRef} className="relative max-w-md flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onFocus={() => {
                if (searchHits.length > 0) setSearchOpen(true);
              }}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Пошук лікарів, постів, послуг, функцій... (Ctrl+K)"
              className="h-9 w-full rounded-xl border border-[#e4e7ec] bg-[#f9fafb] pl-9 pr-3 text-xs text-ink outline-none focus:border-brand focus:bg-white"
            />
            {searchOpen && searchQuery.trim().length >= 2 ? (
              <div className="absolute left-0 right-0 top-11 z-50 max-h-80 overflow-y-auto rounded-2xl border border-[#e4e7ec] bg-white p-1.5 shadow-lg">
                {searching ? (
                  <p className="px-3 py-2.5 text-xs text-ink-muted">Пошук...</p>
                ) : searchHits.length === 0 ? (
                  <p className="px-3 py-2.5 text-xs text-ink-muted">
                    Нічого не знайдено за запитом «{searchQuery}»
                  </p>
                ) : (
                  searchHits.map((hit) => (
                    <Link
                      key={`${hit.kind}-${hit.id}`}
                      href={hit.href}
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                      }}
                      className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-surface-muted"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-ink">{hit.title}</p>
                        <p className="truncate text-[11px] text-ink-muted">{hit.subtitle}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                        {KIND_LABELS[hit.kind]}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
            {/* Notifications Bell */}
            <div ref={notifBoxRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Сповіщення"
                className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#e4e7ec] bg-[#f9fafb] text-ink-secondary transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {totalNotifications > 0 ? (
                  <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {totalNotifications}
                  </span>
                ) : null}
              </button>

              {notifOpen ? (
                <div className="absolute right-0 top-11 z-50 w-80 rounded-2xl border border-[#e4e7ec] bg-white p-3 shadow-xl animate-[popIn_180ms_cubic-bezier(0.22,1,0.36,1)]">
                  <div className="flex items-center justify-between border-b border-[#f0f2f5] pb-2">
                    <p className="text-xs font-semibold text-ink">Сповіщення</p>
                    <span className="text-[11px] text-ink-muted">
                      {totalNotifications > 0 ? `${totalNotifications} активних` : "Усе чисто"}
                    </span>
                  </div>

                  {/* Desktop / Laptop Notification Toggle */}
                  {desktopNotifPerm !== "unsupported" ? (
                    <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-[#f8fafc] px-3 py-2 text-[11px]">
                      <span className="font-medium text-ink-secondary">На ноутбук:</span>
                      {desktopNotifPerm === "granted" ? (
                        <span className="rounded-full bg-[#ecfdf3] px-2 py-0.5 font-semibold text-[#027a48]">
                          Увімкнено
                        </span>
                      ) : desktopNotifPerm === "denied" ? (
                        <span className="text-ink-muted">Заблоковано в браузері</span>
                      ) : (
                        <button
                          type="button"
                          onClick={requestDesktopNotifications}
                          className="cursor-pointer rounded-full bg-brand px-2.5 py-0.5 font-semibold text-white transition-colors hover:bg-brand-hover"
                        >
                          Увімкнути
                        </button>
                      )}
                    </div>
                  ) : null}

                  <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
                    {liveNewLeads.map((lead) => {
                      const timeStr = new Intl.DateTimeFormat("uk-UA", {
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(new Date(lead.createdAt));
                      return (
                        <Link
                          key={lead.id}
                          href={`/admin/leads?leadId=${lead.id}`}
                          onClick={() => setNotifOpen(false)}
                          className="flex items-start justify-between gap-2 rounded-xl bg-[#f5f9ff] px-3 py-2 text-xs transition-colors hover:bg-[#e8f0fe]"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">
                              Нова заявка · {lead.fullName}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                              {lead.serviceName || lead.subject || "Звернення"} ·{" "}
                              {lead.phone && lead.phone !== "—" ? lead.phone : "Чат"}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-brand tabular-nums ring-1 ring-[#e4e7ec]">
                            {timeStr}
                          </span>
                        </Link>
                      );
                    })}

                    {(navBadges?.pendingReviews ?? 0) > 0 ? (
                      <Link
                        href="/admin/reviews"
                        onClick={() => setNotifOpen(false)}
                        className="flex items-center justify-between rounded-xl bg-amber-50/80 px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100/80"
                      >
                        <span>Відгуки на модерації</span>
                        <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-amber-950">
                          {navBadges?.pendingReviews}
                        </span>
                      </Link>
                    ) : null}

                    {totalNotifications === 0 ? (
                      <p className="py-4 text-center text-xs text-ink-muted">
                        Нових сповіщень немає
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>

            <span
              title={`${fullName} (${email})`}
              className="hidden rounded-full bg-brand-soft px-3 py-1 text-[11px] font-semibold text-brand md:inline"
            >
              {ROLE_LABELS[role]}
            </span>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] p-4 sm:p-6 lg:p-7">
          <div key={pathname} className="animate-admin-enter">
            {children}
          </div>
        </main>
      </div>

      {/* 2FA Modal */}
      {twoFaOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/40 p-4 backdrop-blur-[2px] animate-[fadeIn_160ms_ease-out]">
          <div className="w-full max-w-md rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xl animate-[popIn_220ms_cubic-bezier(0.16,1,0.3,1)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-brand" />
                <h2 className="text-base font-semibold text-ink">
                  Двофакторна перевірка (2FA)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setTwoFaOpen(false)}
                className="rounded-lg p-1 text-ink-muted hover:bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {twoFaMsg ? (
              <div
                className={cn(
                  "mt-4 rounded-xl px-3 py-2 text-xs font-medium",
                  twoFaMsg.type === "ok"
                    ? "bg-[#ecfdf3] text-[#027a48]"
                    : "bg-danger/10 text-danger"
                )}
              >
                {twoFaMsg.text}
              </div>
            ) : null}

            {totpEnabled ? (
              <div className="mt-4 space-y-4">
                <p className="text-xs leading-relaxed text-ink-body">
                  Двофакторна перевірка зараз <strong>увімкнена</strong>. Щоб вимкнути її, введіть
                  поточний 6-значний код із додатку (Google Authenticator / Authy).
                </p>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={twoFaCode}
                  onChange={(e) => setTwoFaCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="h-11 w-full rounded-xl border border-[#e4e7ec] px-4 text-center font-mono text-lg tracking-[0.3em] outline-none focus:border-brand"
                />
                <button
                  type="button"
                  disabled={twoFaLoading || twoFaCode.length !== 6}
                  onClick={handleToggle2fa}
                  className="w-full rounded-full bg-danger px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {twoFaLoading ? "Перевірка..." : "Вимкнути 2FA"}
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <p className="text-xs leading-relaxed text-ink-body">
                  Відскануйте QR-код у додатку автентифікації (Google Authenticator, Authy або
                  1Password) та введіть 6-значний код для підтвердження.
                </p>
                {twoFaQr ? (
                  <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#e4e7ec] bg-[#f9fafb] p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={twoFaQr} alt="QR-код для 2FA" className="h-44 w-44 rounded-lg" />
                    {twoFaSecret ? (
                      <code className="select-all text-[11px] text-ink-muted">{twoFaSecret}</code>
                    ) : null}
                  </div>
                ) : twoFaLoading ? (
                  <p className="py-6 text-center text-xs text-ink-muted">Генерація QR-коду...</p>
                ) : null}

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={twoFaCode}
                  onChange={(e) => setTwoFaCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="Введіть 6-значний код"
                  className="h-11 w-full rounded-xl border border-[#e4e7ec] px-4 text-center font-mono text-lg tracking-[0.3em] outline-none focus:border-brand"
                />
                <button
                  type="button"
                  disabled={twoFaLoading || !twoFaSecret || twoFaCode.length !== 6}
                  onClick={handleToggle2fa}
                  className="w-full rounded-full bg-brand px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-dark disabled:opacity-50"
                >
                  {twoFaLoading ? "Перевірка..." : "Увімкнути 2FA"}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Floating Animated Save Toast */}
      {toast ? (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-5 right-5 z-[120] flex items-center gap-2.5 rounded-2xl border border-black/5 bg-ink px-4 py-3 text-sm font-medium text-white shadow-[0_16px_40px_-10px_rgba(5,22,63,0.45)] animate-[popIn_240ms_cubic-bezier(0.22,1,0.36,1)]"
        >
          <span
            className={cn(
              "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full animate-[popIn_320ms_cubic-bezier(0.22,1,0.36,1)]",
              toast.type === "err" ? "bg-rose-500 text-white" : "bg-emerald-500 text-white"
            )}
          >
            {toast.type === "err" ? (
              <X className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
            ) : (
              <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
            )}
          </span>
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  );
}
