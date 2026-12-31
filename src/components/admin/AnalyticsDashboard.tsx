"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Inbox,
  Stethoscope,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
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
  dataHealth,
  canViewLeads,
  canViewPii,
  canWriteBlog,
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

      {/* Recent Leads */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6 lg:col-span-12">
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
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Звернення (останні {period} днів)
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Наведіть на стовпчик для детальної кількості
              </p>
            </div>
            <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-muted">
              {loadingPeriod ? "Оновлення..." : `Всього: ${analytics.totalLeads}`}
            </span>
          </div>

          <div className="relative mt-6 flex h-52 gap-2.5">
            {/* Y-axis scale */}
            <div
              className="flex flex-col justify-between pb-6 pt-4 text-right text-[10px] font-medium text-ink-placeholder tabular-nums"
              aria-hidden="true"
            >
              <span>{maxDayCount}</span>
              <span>{Math.max(1, Math.round(maxDayCount / 2))}</span>
              <span>0</span>
            </div>

            <div className="relative flex-1">
              {/* Subtle horizontal reference gridlines */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-6 top-4 flex flex-col justify-between"
                aria-hidden="true"
              >
                <div className="border-b border-dashed border-[#eef0f3]" />
                <div className="border-b border-dashed border-[#eef0f3]" />
                <div className="border-b border-[#e4e7ec]" />
              </div>

              <div className="relative flex h-full items-end gap-1 sm:gap-1.5">
                {analytics.last14Days.map((day) => {
                  const heightPct =
                    day.count === 0 ? 0 : Math.max(10, Math.round((day.count / maxDayCount) * 100));
                  return (
                    <div
                      key={day.date}
                      className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5 rounded-lg transition-colors duration-200 hover:bg-brand-soft/35"
                    >
                      {/* Hover Tooltip */}
                      <div className="pointer-events-none absolute -top-2 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[10px] font-medium text-white opacity-0 shadow-sm transition-all duration-150 group-hover:opacity-100">
                        {day.label}: <strong className="tabular-nums">{day.count}</strong>
                      </div>

                      <div className="flex w-full flex-1 flex-col items-center justify-end pt-4">
                        <span className="mb-1 h-4 text-[11px] font-semibold text-ink-secondary tabular-nums transition-colors group-hover:text-brand">
                          {day.count > 0 ? day.count : ""}
                        </span>
                        <div className="flex w-full flex-1 items-end justify-center px-0.5">
                          {day.count > 0 ? (
                            <div
                              className="w-full max-w-[26px] rounded-t-md bg-gradient-to-t from-brand to-[#3d86ff] transition-all duration-500 ease-out group-hover:scale-x-105 group-hover:from-brand-hover group-hover:to-brand group-hover:shadow-sm"
                              style={{ height: `${heightPct}%`, minHeight: "8px" }}
                            />
                          ) : (
                            <div className="h-[3px] w-full max-w-[26px] rounded-full bg-[#e4e7ec] transition-colors group-hover:bg-[#cbd5e1]" />
                          )}
                        </div>
                      </div>
                      {period <= 14 ? (
                        <span className="text-[10px] font-medium text-ink-muted tabular-nums transition-colors group-hover:text-ink">
                          {day.label.split(" ")[0]}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">За статусами</h2>
            <span className="text-xs text-ink-muted">Розподіл заявок</span>
          </div>
          <div className="mt-5 space-y-3">
            {analytics.byStatus.map((row) => {
              const totalStatusCount = analytics.byStatus.reduce((s, r) => s + r.count, 0);
              const pct = totalStatusCount > 0 ? Math.round((row.count / totalStatusCount) * 100) : 0;
              const barColor =
                row.status === "new"
                  ? "bg-brand"
                  : row.status === "contacted"
                    ? "bg-amber-500"
                    : row.status === "scheduled"
                      ? "bg-emerald-500"
                      : row.status === "completed"
                        ? "bg-slate-600"
                        : "bg-slate-300";

              return (
                <Link
                  key={row.status}
                  href={`/admin/leads?status=${row.status}`}
                  className="group -mx-2 block rounded-xl px-2.5 py-2 transition-colors hover:bg-surface-subtle"
                >
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-ink transition-colors group-hover:text-brand">
                      {STATUS_NAMES[row.status] ?? row.status}
                    </span>
                    <span className="font-semibold text-ink-secondary tabular-nums">
                      {row.count} <span className="font-normal text-ink-muted">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#f2f4f7]">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-700 ease-out group-hover:brightness-110",
                        barColor
                      )}
                      style={{
                        width: `${row.count > 0 ? Math.max(4, (row.count / maxStatusCount) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Breakdown by Source & Service */}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Джерела заявок</h2>
            <span className="text-xs text-ink-muted">Форми та канали</span>
          </div>
          <div className="mt-4 space-y-3">
            {(() => {
              const maxLeadSource = Math.max(1, ...analytics.bySource.map((s) => s.count));
              const totalLeadSources = analytics.bySource.reduce((s, i) => s + i.count, 0);
              return analytics.bySource.map((item) => {
                const pct = totalLeadSources > 0 ? Math.round((item.count / totalLeadSources) * 100) : 0;
                return (
                  <div
                    key={item.source}
                    className="group -mx-2 rounded-xl px-2 py-1.5 transition-colors hover:bg-surface-subtle"
                  >
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-ink-body group-hover:text-ink">
                        {SOURCE_NAMES[item.source] ?? item.source}
                      </span>
                      <span className="font-semibold text-ink tabular-nums">
                        {item.count} <span className="font-normal text-ink-muted">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[#f2f4f7]">
                      <div
                        className="h-full rounded-full bg-brand transition-all duration-700 ease-out group-hover:bg-brand-hover"
                        style={{
                          width: `${item.count > 0 ? Math.max(4, (item.count / maxLeadSource) * 100) : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>

        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Найпопулярніші напрямки</h2>
            <span className="text-xs text-ink-muted">Топ запитів</span>
          </div>
          {analytics.byService.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">Заявок за обраний період ще немає.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {(() => {
                const maxService = Math.max(1, ...analytics.byService.map((s) => s.count));
                const totalServices = analytics.byService.reduce((s, i) => s + i.count, 0);
                return analytics.byService.map((item) => {
                  const pct = totalServices > 0 ? Math.round((item.count / totalServices) * 100) : 0;
                  return (
                    <div
                      key={item.label}
                      className="group -mx-2 rounded-xl px-2 py-1.5 transition-colors hover:bg-surface-subtle"
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-4 text-xs">
                        <span className="truncate font-medium text-ink-body group-hover:text-ink">
                          {item.label}
                        </span>
                        <span className="shrink-0 font-semibold text-ink tabular-nums">
                          {item.count} <span className="font-normal text-ink-muted">({pct}%)</span>
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[#f2f4f7]">
                        <div
                          className="h-full rounded-full bg-[#3d86ff] transition-all duration-700 ease-out group-hover:bg-brand"
                          style={{
                            width: `${item.count > 0 ? Math.max(4, (item.count / maxService) * 100) : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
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
