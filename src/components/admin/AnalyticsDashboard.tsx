"use client";

import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Download,
  FileText,
  Inbox,
  Mail,
  Plus,
  Server,
  Stethoscope,
  TrendingUp,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { AnalyticsPeriodDays, AnalyticsSummary } from "@/lib/db";
import type { SiteTrafficAnalytics, KpiWithTrend } from "@/lib/site-analytics";
import type { Lead, LeadStatus } from "@/lib/types";
import { cn, formatShortDate, getInitials } from "@/lib/utils";

const SOURCE_NAMES: Record<string, string> = {
  booking_page: "Сторінка запису",
  home_form: "Форма на головній",
  contact_page: "Сторінка контактів",
  floating_drawer: "Швидкий віджет",
  manual_admin: "Додано вручну",
};

const STATUS_NAMES: Record<LeadStatus, string> = {
  new: "Нова",
  contacted: "В роботі",
  scheduled: "Записано",
  completed: "Завершено",
  archived: "Архів",
};

const STATUS_BADGES: Record<LeadStatus, string> = {
  new: "bg-brand-soft text-brand ring-1 ring-brand/20",
  contacted: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  scheduled: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  completed: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
  archived: "bg-slate-100 text-slate-400 ring-1 ring-slate-200",
};

type SystemHealthState = {
  db: { ok: boolean; mode: string };
  leadForm: { ok: boolean };
  smtp: { configured: boolean };
  storage: { ok: boolean; freeMb: number | null; totalMb: number | null };
};

function MiniSparkline({ values }: { values: number[] }) {
  const pts = values.length > 1 ? values : [0, ...values];
  const w = 112;
  const h = 32;
  const max = Math.max(1, ...pts);
  const path = pts
    .map((v, idx) => {
      const x = (idx / (pts.length - 1)) * w;
      const y = h - 4 - (v / max) * (h - 8);
      return `${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-8 w-24 shrink-0 overflow-visible" aria-hidden="true">
      <path
        d={path}
        fill="none"
        stroke="#0b63f6"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function formatRelativeTimeUk(iso: string): string {
  const diffMin = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 60) return `${diffMin} хв тому`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} год тому`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} дн тому`;
}

function TrafficKpiCard({
  title,
  metric,
  href,
}: {
  title: string;
  metric: KpiWithTrend;
  href: string;
}) {
  const todayDiff = metric.today - metric.yesterday;
  const diffLabel =
    todayDiff > 0
      ? `на ${todayDiff} більше, ніж учора`
      : todayDiff < 0
        ? `на ${Math.abs(todayDiff)} менше, ніж учора`
        : "як учора";

  return (
    <Link
      href={href}
      className="group flex items-center justify-between gap-3 rounded-2xl border border-[#e4e7ec] bg-white p-4 transition-colors hover:border-brand/50 hover:bg-brand-soft/10"
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-ink-secondary">{title}</p>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight tabular-nums text-ink">
            {metric.total}
          </span>
          {metric.changePct !== 0 ? (
            <span
              className={cn(
                "text-xs font-semibold tabular-nums",
                metric.changePct > 0 ? "text-emerald-600" : "text-rose-600"
              )}
            >
              {metric.changePct > 0 ? `↗ ${metric.changePct}%` : `↘ ${Math.abs(metric.changePct)}%`}
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-[11px] text-ink-muted">
          {metric.today} сьогодні · {metric.yesterday} учора ({diffLabel})
        </p>
      </div>
      <MiniSparkline values={metric.sparkline} />
    </Link>
  );
}

export function AnalyticsDashboard({
  initialAnalytics,
  initialTraffic,
  recentLeads,
  slaLeads,
  dataHealth,
  canViewLeads,
  canViewPii,
  canWriteDoctors,
  canWriteBlog,
  canManageClinic,
}: {
  initialAnalytics: AnalyticsSummary;
  initialTraffic: SiteTrafficAnalytics;
  recentLeads: Lead[];
  slaLeads: Lead[];
  dataHealth: {
    doctorsWithoutPhoto: number;
    doctorsWithoutCerts: number;
    draftBlogPosts: number;
  };
  canViewLeads: boolean;
  canViewPii: boolean;
  canWriteDoctors: boolean;
  canWriteBlog: boolean;
  canManageClinic: boolean;
}) {
  const [analytics, setAnalytics] = useState<AnalyticsSummary>(initialAnalytics);
  const [traffic, setTraffic] = useState<SiteTrafficAnalytics>(initialTraffic);
  const [period, setPeriod] = useState<AnalyticsPeriodDays>(initialAnalytics.periodDays ?? 14);
  const [loadingPeriod, setLoadingPeriod] = useState(false);
  const [activitySort, setActivitySort] = useState<"importance" | "date">("importance");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [health, setHealth] = useState<SystemHealthState | null>(null);
  const [smtpTestState, setSmtpTestState] = useState<{
    loading: boolean;
    ok?: boolean;
    text?: string;
  }>({ loading: false });

  useEffect(() => {
    fetch("/api/admin/system-health")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: SystemHealthState | null) => {
        if (data) setHealth(data);
      })
      .catch(() => undefined);
  }, []);

  const changePeriod = async (days: AnalyticsPeriodDays) => {
    if (days === period) return;
    setPeriod(days);
    setLoadingPeriod(true);
    try {
      const res = await fetch(`/api/admin/analytics?days=${days}`);
      if (res.ok) {
        const data = (await res.json()) as AnalyticsSummary & {
          traffic?: SiteTrafficAnalytics;
        };
        setAnalytics(data);
        if (data.traffic) setTraffic(data.traffic);
      }
    } finally {
      setLoadingPeriod(false);
    }
  };

  const handleCopyPhone = async (id: string, phone: string) => {
    await navigator.clipboard.writeText(phone);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const handleExportCsv = () => {
    const header = ["ID", "Ім'я", "Телефон", "Email", "Послуга", "Лікар", "Статус", "Джерело", "Дата"];
    const rows = recentLeads.map((l) => [
      l.id,
      l.fullName,
      l.phone,
      l.email ?? "",
      l.serviceName ?? l.subject ?? "",
      l.doctorName ?? "",
      STATUS_NAMES[l.status] ?? l.status,
      SOURCE_NAMES[l.source] ?? l.source,
      l.createdAt,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `venom-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleTestSmtp = async () => {
    setSmtpTestState({ loading: true });
    try {
      const res = await fetch("/api/admin/clinic", { method: "POST", body: "{}" });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        to?: string;
        error?: string;
      } | null;
      if (res.ok && data?.ok) {
        setSmtpTestState({ loading: false, ok: true, text: `Тест надіслано на ${data.to}` });
      } else {
        setSmtpTestState({
          loading: false,
          ok: false,
          text: data?.error || "Не вдалося надіслати тестовий лист.",
        });
      }
    } catch {
      setSmtpTestState({ loading: false, ok: false, text: "Помилка мережі при перевірці SMTP." });
    }
  };

  const maxDayCount = Math.max(1, ...analytics.last14Days.map((d) => d.count));
  const maxStatusCount = Math.max(1, ...analytics.byStatus.map((s) => s.count));

  return (
    <div className="space-y-6">
      {/* Header + Period Switcher + Quick Actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Огляд аналітики</h1>
          <p className="text-sm text-ink-muted">
            Звернення пацієнтів, оперативна черга дзвінків та статистика клініки.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="inline-flex rounded-full border border-[#e4e7ec] bg-white p-1"
            role="group"
            aria-label="Період аналітики"
          >
            {([7, 14, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                disabled={loadingPeriod}
                onClick={() => changePeriod(days)}
                className={cn(
                  "cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                  period === days
                    ? "bg-brand text-white"
                    : "text-ink-secondary hover:text-ink"
                )}
              >
                {days} дн.
              </button>
            ))}
          </div>

          {canWriteBlog ? (
            <Link
              href="/admin/blog?new=1"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e7ec] bg-white px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand/50 hover:text-brand"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Нова стаття
            </Link>
          ) : null}
        </div>
      </div>

      {/* Wix-style Live Traffic Analytics Card (Screenshot 1) */}
      <div className="rounded-2xl border border-[#e4e7ec] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base font-semibold text-ink">Аналітика</h2>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#e4e7ec] bg-[#f9fafb] px-2.5 py-1 text-xs font-medium text-ink-secondary">
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
              {traffic.activeLast30Min} відвідувачів за останні 30 хвилин
            </span>
          </div>
          <Link
            href="/admin/analytics"
            className="text-xs font-semibold text-brand hover:underline"
          >
            Переглянути аналітику сайту →
          </Link>
        </div>

        <p className="mt-1 text-xs text-ink-muted">
          Ваші ключові показники за останні {period} днів
        </p>

        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          <TrafficKpiCard
            title="Сеанси сайту"
            metric={traffic.sessions}
            href="/admin/analytics"
          />
          <TrafficKpiCard
            title="Унікальні відвідувачі"
            metric={traffic.uniqueVisitors}
            href="/admin/analytics"
          />
          <TrafficKpiCard
            title="Натискання на кнопку для зв'язку"
            metric={traffic.contactClicks}
            href="/admin/analytics"
          />
        </div>
      </div>

      {/* Wix-style Activity Feed (Screenshot 2) */}
      {canViewLeads && recentLeads.length > 0 ? (
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink">Стрічка активності</h2>
              <p className="text-xs text-ink-muted">Ваші останні оновлення та вхідні форми.</p>
            </div>
            <div className="inline-flex items-center gap-1 rounded-full border border-[#e4e7ec] bg-[#f9fafb] p-0.5 text-xs">
              <span className="px-2 text-ink-muted">Сортувати за:</span>
              <button
                type="button"
                onClick={() => setActivitySort("importance")}
                className={cn(
                  "cursor-pointer rounded-full px-2.5 py-1 font-medium transition-colors",
                  activitySort === "importance"
                    ? "bg-white text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                Важливістю
              </button>
              <button
                type="button"
                onClick={() => setActivitySort("date")}
                className={cn(
                  "cursor-pointer rounded-full px-2.5 py-1 font-medium transition-colors",
                  activitySort === "date"
                    ? "bg-white text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                Датою
              </button>
            </div>
          </div>

          <div className="mt-4 divide-y divide-[#eef1f6] rounded-2xl border border-[#e4e7ec] bg-[#fcfcfd]">
            {(activitySort === "importance"
              ? [...recentLeads].sort((a, b) => {
                  if (a.status === "new" && b.status !== "new") return -1;
                  if (a.status !== "new" && b.status === "new") return 1;
                  return b.createdAt.localeCompare(a.createdAt);
                })
              : recentLeads
            )
              .slice(0, 4)
              .map((lead) => (
                <div
                  key={lead.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                      {getInitials(lead.fullName)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">
                        {lead.status === "new" ? "Нове заповнення форми" : "Оновлення заявки"}
                      </p>
                      <p className="truncate text-xs text-ink-secondary">
                        <span className="font-medium text-ink">{lead.fullName}</span> заповнює форму{" "}
                        <span className="font-medium text-ink">
                          {SOURCE_NAMES[lead.source] ?? lead.source}
                        </span>
                        {lead.serviceName ? ` · ${lead.serviceName}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-ink-muted">
                      {formatRelativeTimeUk(lead.createdAt)}
                    </span>
                    <Link
                      href={`/admin/leads?lead=${lead.id}`}
                      className="rounded-full border border-[#e4e7ec] bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-brand hover:text-brand"
                    >
                      Переглянути відповідь
                    </Link>
                  </div>
                </div>
              ))}
          </div>
        </div>
      ) : null}

      {/* Clickable KPI Row (flat border/bg hover, no cheap lift) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href={canViewLeads ? "/admin/leads" : "/admin"}
          className="group rounded-2xl border border-[#e4e7ec] bg-white p-5 transition-colors hover:border-brand/50 hover:bg-brand-soft/15"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Усього заявок ({period} дн.)
            </p>
            <div className="flex items-center gap-1 text-brand">
              <Inbox className="h-4 w-4" aria-hidden="true" />
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-ink">
            {analytics.totalLeads}
          </p>
          <p className="mt-1 text-xs text-ink-muted">{analytics.newLeads} очікують відповіді</p>
        </Link>

        <Link
          href={canViewLeads ? "/admin/leads?status=scheduled" : "/admin"}
          className="group rounded-2xl border border-[#e4e7ec] bg-white p-5 transition-colors hover:border-emerald-500/60 hover:bg-emerald-50/25"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Записано / Завершено
            </p>
            <div className="flex items-center gap-1 text-success">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-ink">
            {analytics.scheduledLeads + analytics.completedLeads}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {analytics.scheduledLeads} записано · {analytics.completedLeads} завершено
          </p>
        </Link>

        <Link
          href={canViewLeads ? "/admin/leads?status=new" : "/admin"}
          className="group rounded-2xl border border-[#e4e7ec] bg-white p-5 transition-colors hover:border-brand/50 hover:bg-brand-soft/15"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Конверсія
            </p>
            <div className="flex items-center gap-1 text-brand">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-ink">
            {analytics.conversionRate}%
          </p>
          <p className="mt-1 text-xs text-ink-muted">Заявки, переведені у запис</p>
        </Link>

        <Link
          href="/admin/doctors"
          className="group rounded-2xl border border-[#e4e7ec] bg-white p-5 transition-colors hover:border-brand/50 hover:bg-brand-soft/15"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Лікарі та сертифікати
            </p>
            <div className="flex items-center gap-1 text-brand">
              <Stethoscope className="h-4 w-4" aria-hidden="true" />
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-ink">
            {analytics.activeDoctors}
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
            <Award className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            {analytics.totalCertificates} сертифікатів завантажено
          </p>
        </Link>
      </div>

      {/* HIGH PRIORITY: SLA Queue (larger) + Recent Leads */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Prominent SLA Queue */}
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-ink">Потребують дзвінка (SLA)</h2>
                <p className="text-xs text-ink-muted">
                  Нові заявки без відповіді понад 1 годину
                </p>
              </div>
            </div>
            <Link
              href="/admin/leads?status=new"
              className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 transition-colors hover:bg-amber-100"
            >
              {slaLeads.length} нових →
            </Link>
          </div>

          {slaLeads.length === 0 ? (
            <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-emerald-50/70 p-4 text-emerald-800">
              <div className="flex items-center gap-2 text-sm font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Усі прострочені заявки опрацьовані вчасно.</span>
              </div>
              {canViewLeads ? (
                <Link
                  href="/admin/leads?status=new"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Переглянути чергу нових заявок ({analytics.newLeads}) →
                </Link>
              ) : null}
            </div>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {slaLeads.slice(0, 5).map((lead) => (
                <li
                  key={lead.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/35 px-4 py-3"
                >
                  <Link
                    href={`/admin/leads?leadId=${lead.id}`}
                    className="min-w-0 flex-1 group"
                  >
                    <p className="truncate text-sm font-semibold text-ink group-hover:text-brand">
                      {canViewPii ? lead.fullName : "Заявка пацієнта"}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {canViewPii ? lead.phone : formatShortDate(lead.createdAt)} ·{" "}
                      {lead.serviceName || "Консультація"}
                    </p>
                  </Link>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {canViewPii ? (
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(lead.id, lead.phone)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#e4e7ec] bg-white text-ink-secondary hover:border-brand/50 hover:text-brand"
                        title="Скопіювати телефон"
                      >
                        {copiedId === lead.id ? (
                          <Check className="h-3.5 w-3.5 text-success" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    ) : null}
                    {canViewLeads ? (
                      <Link
                        href={`/admin/leads?leadId=${lead.id}`}
                        className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-brand ring-1 ring-[#e4e7ec] transition-colors hover:bg-brand-soft"
                      >
                        Відкрити
                      </Link>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Leads (High Priority) */}
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink">
                {canViewPii ? "Останні заявки" : "Останні звернення (знеособлено)"}
              </h2>
              <p className="text-xs text-ink-muted">Натисніть на пацієнта, щоб відкрити картку заявки</p>
            </div>
            {canViewLeads ? (
              <Link href="/admin/leads" className="text-xs font-semibold text-brand hover:underline">
                Усі заявки →
              </Link>
            ) : null}
          </div>

          {recentLeads.length === 0 ? (
            <p className="mt-5 text-sm text-ink-muted">Заявок ще немає.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#e4e7ec] text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    {canViewPii ? <th className="py-2 pr-3">Пацієнт</th> : null}
                    {canViewPii ? <th className="py-2 pr-3">Телефон</th> : null}
                    <th className="py-2 pr-3">Послуга</th>
                    <th className="py-2 pr-3">Статус</th>
                    <th className="py-2 text-right">Дата</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e4e7ec]">
                  {recentLeads.slice(0, 6).map((lead) => (
                    <tr
                      key={lead.id}
                      className={cn(
                        "transition-colors hover:bg-surface-subtle",
                        lead.status === "new" ? "bg-brand-soft/20" : undefined
                      )}
                    >
                      {canViewPii ? (
                        <td className="py-3 pr-3 font-medium text-ink">
                          <Link
                            href={`/admin/leads?leadId=${lead.id}`}
                            className="inline-flex items-center gap-2 hover:text-brand"
                          >
                            {lead.status === "new" ? (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-brand" title="Нова" />
                            ) : null}
                            <span>{lead.fullName}</span>
                          </Link>
                        </td>
                      ) : null}
                      {canViewPii ? (
                        <td className="py-3 pr-3 text-xs text-ink-body">
                          <div className="inline-flex items-center gap-1">
                            <span>{lead.phone}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyPhone(`rec-${lead.id}`, lead.phone)}
                              className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded text-ink-muted hover:text-brand"
                              title="Скопіювати"
                            >
                              {copiedId === `rec-${lead.id}` ? (
                                <Check className="h-3 w-3 text-success" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        </td>
                      ) : null}
                      <td className="py-3 pr-3 text-xs text-ink-body">
                        <Link href={`/admin/leads?leadId=${lead.id}`} className="hover:text-brand">
                          {lead.serviceName || lead.subject || "Загальний запит"}
                        </Link>
                      </td>
                      <td className="py-3 pr-3">
                        <Link
                          href={`/admin/leads?status=${lead.status}`}
                          className={cn(
                            "inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold",
                            STATUS_BADGES[lead.status]
                          )}
                        >
                          {STATUS_NAMES[lead.status] ?? lead.status}
                        </Link>
                      </td>
                      <td className="py-3 text-right text-xs text-ink-muted">
                        {formatShortDate(lead.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">
              Звернення (останні {period} днів)
            </h2>
            <span className="text-xs text-ink-muted">
              {loadingPeriod ? "Оновлення..." : "Щоденна кількість"}
            </span>
          </div>
          <div className="mt-6 flex h-44 items-end gap-1.5">
            {analytics.last14Days.map((day) => {
              const heightPct = day.count === 0 ? 4 : Math.max(10, (day.count / maxDayCount) * 100);
              return (
                <div
                  key={day.date}
                  className="flex flex-1 flex-col items-center justify-end gap-1.5"
                  title={`${day.label}: ${day.count}`}
                >
                  <span className="text-[10px] font-medium text-ink-muted tabular-nums">
                    {day.count > 0 ? day.count : ""}
                  </span>
                  <div
                    className={cn(
                      "w-full rounded-t-lg transition-all",
                      day.count > 0 ? "bg-brand" : "bg-[#e4e7ec]"
                    )}
                    style={{ height: `${heightPct}%` }}
                  />
                  {period <= 14 ? (
                    <span className="hidden text-[9px] text-ink-muted sm:inline">
                      {day.label.split(" ")[0]}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-ink">За статусами</h2>
          <div className="mt-5 space-y-3.5">
            {analytics.byStatus.map((row) => (
              <Link
                key={row.status}
                href={`/admin/leads?status=${row.status}`}
                className="block rounded-lg p-1 -mx-1 transition-colors hover:bg-surface-subtle"
              >
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-ink">
                    {STATUS_NAMES[row.status] ?? row.status}
                  </span>
                  <span className="font-semibold text-ink-muted tabular-nums">{row.count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#f2f4f7]">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${(row.count / maxStatusCount) * 100}%` }}
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Breakdown by Source & Service */}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6">
          <h2 className="text-base font-semibold text-ink">Джерела заявок</h2>
          <ul className="mt-4 divide-y divide-[#e4e7ec]">
            {analytics.bySource.map((item) => (
              <li key={item.source} className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-ink-body">{SOURCE_NAMES[item.source] ?? item.source}</span>
                <span className="font-semibold text-ink tabular-nums">{item.count}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6">
          <h2 className="text-base font-semibold text-ink">Найпопулярніші напрямки</h2>
          {analytics.byService.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">Заявок за обраний період ще немає.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[#e4e7ec]">
              {analytics.byService.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <span className="truncate text-ink-body">{item.label}</span>
                  <span className="shrink-0 font-semibold text-ink tabular-nums">{item.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Data Health */}
      <div className="rounded-2xl border border-[#e4e7ec] bg-white p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-ink">Повнота профілів та контенту</h2>
            <p className="text-xs text-ink-muted">
              Натисніть на картку, щоб перейти до заповнення
            </p>
          </div>
          <Link
            href="/admin/doctors"
            className="text-xs font-semibold text-brand hover:underline"
          >
            До лікарів →
          </Link>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Link
            href="/admin/doctors?filter=no-photo"
            className="flex flex-col justify-between rounded-xl border border-[#e4e7ec] p-3.5 transition-colors hover:border-brand/50 hover:bg-surface-subtle"
          >
            <span className="text-xs font-medium text-ink">Лікарі без фото</span>
            <span className="mt-1 text-[11px] text-ink-muted">Портрети на картках</span>
            <span
              className={cn(
                "mt-2 self-start rounded-full px-2.5 py-0.5 text-xs font-semibold",
                dataHealth.doctorsWithoutPhoto > 0
                  ? "bg-amber-50 text-amber-700"
                  : "bg-emerald-50 text-emerald-700"
              )}
            >
              {dataHealth.doctorsWithoutPhoto === 0
                ? "Усі з фото"
                : `${dataHealth.doctorsWithoutPhoto} без фото`}
            </span>
          </Link>

          <Link
            href="/admin/doctors?filter=no-certs"
            className="flex flex-col justify-between rounded-xl border border-[#e4e7ec] p-3.5 transition-colors hover:border-brand/50 hover:bg-surface-subtle"
          >
            <span className="text-xs font-medium text-ink">Без сертифікатів</span>
            <span className="mt-1 text-[11px] text-ink-muted">Дипломи та курси</span>
            <span
              className={cn(
                "mt-2 self-start rounded-full px-2.5 py-0.5 text-xs font-semibold",
                dataHealth.doctorsWithoutCerts > 0
                  ? "bg-amber-50 text-amber-700"
                  : "bg-emerald-50 text-emerald-700"
              )}
            >
              {dataHealth.doctorsWithoutCerts === 0
                ? "Усі заповнені"
                : `${dataHealth.doctorsWithoutCerts} без сканів`}
            </span>
          </Link>

          <Link
            href="/admin/blog?status=draft"
            className="flex flex-col justify-between rounded-xl border border-[#e4e7ec] p-3.5 transition-colors hover:border-brand/50 hover:bg-surface-subtle"
          >
            <span className="text-xs font-medium text-ink">Чернетки блогу</span>
            <span className="mt-1 text-[11px] text-ink-muted">Неопубліковані статті</span>
            <span className="mt-2 self-start rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-semibold text-ink-secondary">
              {dataHealth.draftBlogPosts} чернеток
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
