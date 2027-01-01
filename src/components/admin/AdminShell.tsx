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
  Laptop,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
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

  const totpEnabled = initialTotpEnabled;

  // Notifications & Toast state
  const [notifOpen, setNotifOpen] = useState(false);
  const notifBoxRef = useRef<HTMLDivElement>(null);
  const [liveNewLeads, setLiveNewLeads] = useState<Lead[]>(initialNewLeads);
  const seenLeadIdsRef = useRef<Set<string>>(new Set(initialNewLeads.map((l) => l.id)));
  const [desktopNotifPerm, setDesktopNotifPerm] = useState<NotificationPermission | "unsupported">(
    "default"
  );
  const [smtpConfigured, setSmtpConfigured] = useState<boolean | null>(null);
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

  const sendTestLaptopNotification = () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") {
      void requestDesktopNotifications();
      return;
    }
    showAdminToast("Тестове сповіщення надіслано на ноутбук");
    new Notification(`Тестове сповіщення — ${clinicShortName}`, {
      body: "Сповіщення на ноутбук працюють коректно. Нові заявки з'являтимуться миттєво.",
      tag: "venom-test-notif",
    });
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
        const data = (await res.json()) as { leads?: Lead[]; smtpConfigured?: boolean };
        const fresh = data.leads ?? [];
        if (typeof data.smtpConfigured === "boolean") {
          setSmtpConfigured(data.smtpConfigured);
        }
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
          <div ref={searchBoxRef} className="relative min-w-0 flex-1 sm:max-w-md">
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
              placeholder="Пошук..."
              aria-label="Глобальний пошук в адмін-панелі"
              className="h-9 w-full rounded-xl border border-[#e4e7ec] bg-[#f9fafb] pl-9 pr-14 text-xs text-ink outline-none transition-colors focus:border-brand focus:bg-white sm:pr-16"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSearchHits([]);
                  setSearchOpen(false);
                }}
                aria-label="Очистити пошук"
                className="absolute right-2.5 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 items-center rounded-md border border-[#e4e7ec] bg-white px-1.5 py-0.5 text-[10px] font-medium text-ink-muted sm:inline-flex">
                Ctrl+K
              </kbd>
            )}
            {searchOpen && searchQuery.trim().length >= 2 ? (
              <div className="fixed inset-x-3 top-[4.25rem] z-50 max-h-[70vh] overflow-y-auto rounded-2xl border border-[#e4e7ec] bg-white p-1.5 shadow-xl sm:absolute sm:inset-x-auto sm:left-0 sm:right-0 sm:top-11 sm:max-h-80">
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
                <div className="fixed right-3 top-[4.25rem] z-50 w-[calc(100vw-1.5rem)] max-w-[23.5rem] overflow-hidden rounded-2xl border border-[#e4e7ec] bg-white shadow-2xl animate-[popIn_180ms_cubic-bezier(0.22,1,0.36,1)] sm:absolute sm:right-0 sm:top-11 sm:w-[23.5rem]">
                  {/* Header */}
                  <div className="flex items-center justify-between border-b border-[#eef0f4] bg-[#fafbfc] px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-brand-soft text-brand">
                        <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <p className="text-xs font-semibold text-ink">Сповіщення</p>
                      {totalNotifications > 0 ? (
                        <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-600">
                          {totalNotifications}
                        </span>
                      ) : null}
                    </div>
                    <Link
                      href="/admin/leads"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] font-semibold text-brand hover:underline"
                    >
                      Усі заявки →
                    </Link>
                  </div>

                  {/* Channels status */}
                  <div className="space-y-1.5 border-b border-[#eef0f4] bg-white px-3.5 py-2.5">
                    {desktopNotifPerm !== "unsupported" ? (
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-[#f8fafc] px-3 py-2 text-[11px]">
                        <span className="flex items-center gap-2 font-medium text-ink">
                          <Laptop className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                          <span>На ноутбук</span>
                        </span>
                        {desktopNotifPerm === "granted" ? (
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-full bg-[#ecfdf3] px-2 py-0.5 font-semibold text-[#027a48]">
                              Увімкнено
                            </span>
                            <button
                              type="button"
                              onClick={sendTestLaptopNotification}
                              className="cursor-pointer rounded-full border border-[#e4e7ec] bg-white px-2 py-0.5 font-semibold text-ink-secondary transition-colors hover:border-brand hover:text-brand"
                            >
                              Тест
                            </button>
                          </div>
                        ) : desktopNotifPerm === "denied" ? (
                          <span className="text-danger">Заблоковано в браузері</span>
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

                    <div className="flex items-center justify-between gap-2 rounded-xl bg-[#f8fafc] px-3 py-2 text-[11px]">
                      <span className="flex items-center gap-2 font-medium text-ink">
                        <Mail className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                        <span>На телефон (Email)</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        {smtpConfigured === true ? (
                          <span className="rounded-full bg-[#ecfdf3] px-2 py-0.5 font-semibold text-[#027a48]">
                            Активно
                          </span>
                        ) : smtpConfigured === false ? (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                            Потрібен SMTP
                          </span>
                        ) : null}
                        <Link
                          href="/admin/clinic"
                          onClick={() => setNotifOpen(false)}
                          className="rounded-full border border-[#e4e7ec] bg-white px-2 py-0.5 font-semibold text-ink-secondary transition-colors hover:border-brand hover:text-brand"
                        >
                          Налаштувати
                        </Link>
                      </div>
                    </div>
                  </div>

                  {/* Notifications list */}
                  <div className="max-h-72 space-y-1.5 overflow-y-auto p-3">
                    {liveNewLeads.map((lead) => {
                      const timeStr = new Intl.DateTimeFormat("uk-UA", {
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(new Date(lead.createdAt));
                      const isChat = lead.source === "floating_drawer";
                      return (
                        <Link
                          key={lead.id}
                          href={`/admin/leads?leadId=${lead.id}`}
                          onClick={() => setNotifOpen(false)}
                          className="flex items-start gap-2.5 rounded-xl border border-[#eef2f8] bg-[#f8fbff] p-2.5 text-xs transition-colors hover:border-brand/30 hover:bg-[#edf4ff]"
                        >
                          <span
                            className={cn(
                              "mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                              isChat ? "bg-brand text-white" : "bg-brand-soft text-brand"
                            )}
                          >
                            {isChat ? (
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate font-semibold text-ink">{lead.fullName}</p>
                              <span className="shrink-0 text-[10px] font-semibold text-brand tabular-nums">
                                {timeStr}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                              {isChat ? "Швидкий чат" : lead.serviceName || lead.subject || "Нова заявка"} ·{" "}
                              {lead.phone && lead.phone !== "—" ? lead.phone : "Без номера"}
                            </p>
                          </div>
                        </Link>
                      );
                    })}

                    {(navBadges?.pendingReviews ?? 0) > 0 ? (
                      <Link
                        href="/admin/reviews"
                        onClick={() => setNotifOpen(false)}
                        className="flex items-center justify-between rounded-xl border border-amber-200/70 bg-amber-50/80 px-3 py-2.5 text-xs font-medium text-amber-900 hover:bg-amber-100/80"
                      >
                        <span>Відгуки на модерації</span>
                        <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-amber-950">
                          {navBadges?.pendingReviews}
                        </span>
                      </Link>
                    ) : null}

                    {totalNotifications === 0 ? (
                      <div className="py-6 text-center">
                        <Bell className="mx-auto h-5 w-5 text-ink-muted/50" aria-hidden="true" />
                        <p className="mt-1.5 text-xs font-medium text-ink-muted">
                          Нових сповіщень немає
                        </p>
                      </div>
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
