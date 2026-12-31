"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Clock,
  Eye,
  FileText,
  MapPin,
  MousePointerClick,
  RefreshCw,
  Users,
} from "lucide-react";
import { WorldSessionMap } from "@/components/admin/WorldSessionMap";
import type { AnalyticsPeriodDays, AnalyticsSummary } from "@/lib/db";
import type { SiteTrafficAnalytics, TrafficSourceCategory } from "@/lib/site-analytics";
import { cn } from "@/lib/utils";

function formatDuration(sec: number): string {
  if (sec <= 0) return "0 с";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s} с`;
  return `${m} хв ${s} с`;
}

const PATH_LABELS: Record<string, string> = {
  "/": "Головна сторінка",
  "/about": "Про клініку",
  "/services": "Усі послуги",
  "/doctors": "Команда лікарів",
  "/our-team": "Команда лікарів",
  "/contact": "Контакти",
  "/book-appointment": "Запис на прийом",
  "/blog": "Блог",
  "/privacy-policy": "Політика конфіденційності",
  "/legal": "Правова інформація",
};

const DIRECTION_LABELS: Record<string, string> = {
  consultations: "Консультації лікарів",
  vascular: "Судини",
  "ultrasound-general": "УЗД загальне",
  "ultrasound-complex": "Комплексні УЗД",
  "ultrasound-packages": "Пакетні УЗД",
  compression: "Компресійні панчохи",
  "ultrasound-diagnostics": "УЗД діагностика",
  "vascular-surgery": "Хірургія вен",
  cardiology: "Кардіологія",
  traumatology: "Ортопедія і травматологія",
  "skin-lesions": "Новоутворення шкіри",
  urology: "Урологія",
  gynecology: "Гінекологія",
};

function formatPageLabel(path: string): { title: string; subtitle: string } {
  if (PATH_LABELS[path]) {
    return { title: PATH_LABELS[path], subtitle: path };
  }
  if (path.startsWith("/directions/")) {
    const slug = path.replace("/directions/", "");
    return { title: DIRECTION_LABELS[slug] ?? `Напрямок: ${slug}`, subtitle: path };
  }
  if (path.startsWith("/services/")) {
    const slug = path.replace("/services/", "").replace(/-/g, " ");
    return { title: `Послуга: ${slug}`, subtitle: path };
  }
  if (path.startsWith("/doctors/")) {
    const slug = path.replace("/doctors/", "").replace(/-/g, " ");
    return { title: `Лікар: ${slug}`, subtitle: path };
  }
  if (path.startsWith("/blog/")) {
    return { title: "Стаття блогу", subtitle: path };
  }
  return { title: path, subtitle: path };
}

const JOURNEY_STEP_META: Array<{ title: string; hint: string }> = [
  { title: "1. Вхід на сайт", hint: "З якої сторінки починають" },
  { title: "2. Перший перехід", hint: "Куди переходять далі" },
  { title: "3. Ознайомлення", hint: "Що вивчають глибше" },
  { title: "4. Цільовий крок", hint: "Запис, лікар або послуга" },
];

function SessionsAreaChart({
  data,
}: {
  data: { date: string; label: string; sessions: number; visitors?: number }[];
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const width = 460;
  const height = 165;
  const padX = 12;
  const padY = 14;
  const maxVal = Math.max(4, ...data.map((d) => d.sessions));

  const points = data.map((d, i) => {
    const x =
      data.length <= 1
        ? width / 2
        : padX + (i / (data.length - 1)) * (width - padX * 2);
    const y = height - padY - (d.sessions / maxVal) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height - padY} L ${points[0].x.toFixed(1)} ${height - padY} Z`
      : "";

  const stepLabel = Math.max(1, Math.floor(points.length / 4));
  const hovered = hoveredIdx !== null ? points[hoveredIdx] ?? null : null;

  return (
    <div className="relative w-full">
      {hovered ? (
        <div
          className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 rounded-xl border border-[#e4e7ec] bg-ink px-2.5 py-1 text-[11px] font-medium text-white shadow-md whitespace-nowrap"
          style={{
            left: `${Math.max(14, Math.min(86, (hovered.x / width) * 100))}%`,
          }}
        >
          <span className="text-white/75">{hovered.label}:</span>{" "}
          <strong className="tabular-nums">{hovered.sessions} сеанс.</strong>
        </div>
      ) : null}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full overflow-visible"
        onMouseLeave={() => setHoveredIdx(null)}
        onMouseMove={(e) => {
          if (points.length === 0) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = ((e.clientX - rect.left) / rect.width) * width;
          let closest = 0;
          let minDist = Infinity;
          for (let i = 0; i < points.length; i++) {
            const dist = Math.abs(points[i].x - relX);
            if (dist < minDist) {
              minDist = dist;
              closest = i;
            }
          }
          setHoveredIdx(closest);
        }}
      >
        <defs>
          <linearGradient id="sessionsGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0b63f6" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0b63f6" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((t) => {
          const y = height - padY - t * (height - padY * 2);
          return (
            <line
              key={t}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#eef1f6"
              strokeWidth="1"
            />
          );
        })}
        {areaPath ? <path d={areaPath} fill="url(#sessionsGrad)" /> : null}
        <path
          d={linePath}
          fill="none"
          stroke="#0b63f6"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {hovered ? (
          <g>
            <line
              x1={hovered.x}
              x2={hovered.x}
              y1={padY}
              y2={height - padY}
              stroke="#0b63f6"
              strokeWidth="1.2"
              strokeDasharray="3 3"
              opacity="0.7"
            />
            <circle cx={hovered.x} cy={hovered.y} r="7" fill="#0b63f6" fillOpacity="0.18" />
            <circle
              cx={hovered.x}
              cy={hovered.y}
              r="4"
              fill="#0b63f6"
              stroke="#ffffff"
              strokeWidth="2"
            />
          </g>
        ) : null}
      </svg>

      <div className="mt-1 flex items-center justify-between text-[11px] text-ink-muted">
        {points
          .filter((_, idx) => idx === 0 || idx === points.length - 1 || idx % stepLabel === 0)
          .slice(0, 5)
          .map((p) => (
            <span key={p.date}>{p.label}</span>
          ))}
      </div>
    </div>
  );
}

function DonutChart({
  primaryPct,
  primaryLabel,
  primaryCount,
  secondaryLabel,
  secondaryCount,
  centerValue,
  centerTitle,
}: {
  primaryPct: number;
  primaryLabel: string;
  primaryCount: number;
  secondaryLabel: string;
  secondaryCount: number;
  centerValue: number | string;
  centerTitle: string;
}) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, primaryPct));
  const dash = (clamped / 100) * c;
  const secondaryPct = primaryCount + secondaryCount > 0 ? 100 - clamped : 0;

  return (
    <div className="flex items-center gap-6">
      <div className="relative h-28 w-28 shrink-0">
        <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
          <circle cx="55" cy="55" r={r} fill="none" stroke="#dbeafe" strokeWidth="14" />
          {clamped > 0 ? (
            <circle
              cx="55"
              cy="55"
              r={r}
              fill="none"
              stroke="#0b63f6"
              strokeWidth="14"
              strokeDasharray={`${dash} ${c}`}
              strokeLinecap={clamped >= 99 ? "butt" : "round"}
            />
          ) : null}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] font-medium text-ink-muted">{centerTitle}</span>
          <span className="text-lg font-semibold text-ink tabular-nums">{centerValue}</span>
        </div>
      </div>

      <div className="space-y-2.5 text-xs">
        <div>
          <div className="flex items-center gap-2 font-medium text-ink">
            <span className="h-2.5 w-2.5 rounded-full bg-brand" />
            <span>{primaryLabel}</span>
          </div>
          <p className="mt-0.5 pl-4.5 font-semibold text-ink tabular-nums">
            {clamped}% <span className="font-normal text-ink-muted">· {primaryCount}</span>
          </p>
        </div>
        <div>
          <div className="flex items-center gap-2 font-medium text-ink">
            <span className="h-2.5 w-2.5 rounded-full bg-[#93c5fd]" />
            <span>{secondaryLabel}</span>
          </div>
          <p className="mt-0.5 pl-4.5 font-semibold text-ink tabular-nums">
            {secondaryPct}% <span className="font-normal text-ink-muted">· {secondaryCount}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

const SOURCE_LABELS_UK: Record<string, string> = {
  booking_page: "Сторінка запису",
  home_form: "Форма на головній",
  contact_page: "Сторінка контактів",
  floating_drawer: "Швидкий чат",
  manual_admin: "Додано вручну",
};

export function DetailedAnalyticsView({
  initialAnalytics,
  initialTraffic,
}: {
  initialAnalytics: AnalyticsSummary;
  initialTraffic: SiteTrafficAnalytics;
}) {
  const [period, setPeriod] = useState<AnalyticsPeriodDays>(
    (initialAnalytics.periodDays as AnalyticsPeriodDays) ?? 14
  );
  const [traffic, setTraffic] = useState<SiteTrafficAnalytics>(initialTraffic);
  const [analytics, setAnalytics] = useState<AnalyticsSummary>(initialAnalytics);
  const [loading, setLoading] = useState(false);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [sourceCategory, setSourceCategory] = useState<"all" | TrafficSourceCategory>("all");

  const refreshAnalytics = async (targetPeriod: AnalyticsPeriodDays) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics?days=${targetPeriod}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as AnalyticsSummary & {
          traffic?: SiteTrafficAnalytics;
        };
        setAnalytics(data);
        if (data.traffic) setTraffic(data.traffic);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshAnalytics(period);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changePeriod = async (days: AnalyticsPeriodDays) => {
    if (days === period) return;
    setPeriod(days);
    await refreshAnalytics(days);
  };

  const maxPage = Math.max(1, ...traffic.topPages.map((p) => p.count));
  const maxCity = Math.max(1, ...traffic.locations.map((l) => l.count));
  const conversionRate =
    traffic.sessions.total > 0
      ? `${((analytics.totalLeads / traffic.sessions.total) * 100).toFixed(1)}%`
      : "0%";

  return (
    <div className="space-y-6">
      {/* Header & Period Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brand">
            Аналітика сайту
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-ink sm:text-3xl">
            Відвідувачі, трафік та переходи
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Повна картина візитів, географії, пристроїв і шляху пацієнтів до запису.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshAnalytics(period)}
            disabled={loading}
            title="Оновити аналітику"
            aria-label="Оновити аналітику"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#e4e7ec] bg-white text-ink-secondary transition-colors hover:bg-[#f5f6f8] disabled:opacity-50"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          </button>

          <div className="inline-flex items-center rounded-full border border-[#e4e7ec] bg-white p-1">
            {([7, 14, 30] as AnalyticsPeriodDays[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => changePeriod(d)}
                disabled={loading}
                className={cn(
                  "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                  period === d ? "bg-ink text-white" : "text-ink-secondary hover:text-ink"
                )}
              >
                Останні {d} днів
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Level 1: Key Summary KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-4">
          <p className="text-xs font-medium text-ink-muted">Сеанси сайту</p>
          <p className="mt-1.5 text-2xl font-semibold text-ink tabular-nums">
            {traffic.sessions.total}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">Сьогодні: {traffic.sessions.today}</p>
        </div>

        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-4">
          <p className="text-xs font-medium text-ink-muted">Унікальні відвідувачі</p>
          <p className="mt-1.5 text-2xl font-semibold text-ink tabular-nums">
            {traffic.uniqueVisitors.total}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            Активних зараз: {traffic.activeLast30Min}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-4">
          <p className="text-xs font-medium text-ink-muted">Конверсія у заявки</p>
          <p className="mt-1.5 text-2xl font-semibold text-brand tabular-nums">{conversionRate}</p>
          <p className="mt-1 text-[11px] text-ink-muted">
            Кліків зв&apos;язку: {traffic.contactClicks.total}
          </p>
        </div>

        <Link
          href="/admin/leads"
          className="group rounded-2xl border border-[#e4e7ec] bg-white p-4 transition-colors hover:border-brand/40 hover:bg-[#f8fbff]"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">Отримані заявки</p>
            <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand" />
          </div>
          <p className="mt-1.5 text-2xl font-semibold text-ink tabular-nums">
            {analytics.totalLeads}
          </p>
          <p className="mt-1 text-[11px] text-brand">Перейти у «Вхідні» →</p>
        </Link>
      </div>

      {/* Level 2: Traffic, Sources & Geography */}
      <div className="rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">Трафік, джерела та географія</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-medium text-brand">
            <Activity className="h-3.5 w-3.5" />
            {traffic.activeLast30Min} за останні 30 хв
          </span>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* 1. Сеанси за певний час */}
          <div className="rounded-2xl border border-[#e4e7ec] bg-[#fcfcfd] p-4">
            <p className="text-sm font-semibold text-ink">Сеанси за певний час</p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Усього: <strong className="text-ink">{traffic.sessions.total}</strong> за {period} дн.
            </p>
            <div className="mt-4">
              <SessionsAreaChart data={traffic.sessionsByDay} />
            </div>
          </div>

          {/* 2. Сеанси за джерелом і категорією */}
          <div className="rounded-2xl border border-[#e4e7ec] bg-[#fcfcfd] p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink">Сеанси за джерелом і категорією</p>
                <p className="mt-0.5 text-xs text-ink-muted">Пошук, ШІ-платформи, соцмережі, прямі</p>
              </div>
              <select
                value={sourceCategory}
                onChange={(e) =>
                  setSourceCategory(e.target.value as "all" | TrafficSourceCategory)
                }
                aria-label="Фільтр категорії джерел"
                className="rounded-lg border border-[#e4e7ec] bg-white px-2 py-1 text-[11px] font-medium text-ink focus:border-brand focus:outline-none"
              >
                <option value="all">Усі категорії</option>
                <option value="search">Пошукові системи</option>
                <option value="ai">Платформи ШІ</option>
                <option value="social">Соцмережі</option>
                <option value="messenger">Месенджери</option>
                <option value="direct">Прямий перехід</option>
              </select>
            </div>
            <div className="mt-4 space-y-3.5">
              {(() => {
                const visibleSources =
                  sourceCategory === "all"
                    ? traffic.trafficSources
                    : traffic.trafficSources.filter((s) => s.category === sourceCategory);
                const localMax = Math.max(1, ...visibleSources.map((s) => s.count));

                if (visibleSources.length === 0) {
                  return (
                    <p className="text-xs text-ink-muted">
                      У цій категорії ще немає зафіксованих переходів.
                    </p>
                  );
                }

                return visibleSources.map((src) => (
                  <div key={src.source}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-ink">{src.label}</span>
                      <div className="flex shrink-0 items-center gap-2 tabular-nums">
                        {src.changePct !== 0 ? (
                          <span
                            className={cn(
                              "text-[11px] font-semibold",
                              src.changePct > 0 ? "text-emerald-600" : "text-rose-500"
                            )}
                          >
                            {src.changePct > 0 ? `↗ ${src.changePct}%` : `↘ ${Math.abs(src.changePct)}%`}
                          </span>
                        ) : null}
                        <span className="font-semibold text-ink">{src.count}</span>
                      </div>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#e8ecf4]">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          src.category === "ai" ? "bg-violet-500" : "bg-brand"
                        )}
                        style={{
                          width: `${src.count > 0 ? Math.max(4, (src.count / localMax) * 100) : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>

          {/* 3. Сеанси за розташуванням + інтерактивна карта світу */}
          <div className="rounded-2xl border border-[#e4e7ec] bg-[#fcfcfd] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink">Сеанси за розташуванням</p>
                <p className="mt-0.5 text-xs text-ink-muted">Натисніть локацію для підсвітки</p>
              </div>
              {selectedCity ? (
                <button
                  type="button"
                  onClick={() => setSelectedCity(null)}
                  className="cursor-pointer text-[11px] font-semibold text-brand hover:underline"
                >
                  Усі
                </button>
              ) : null}
            </div>

            <div className="mt-3">
              <WorldSessionMap
                locations={traffic.locations}
                compact
                selectedCity={selectedCity}
              />
            </div>

            <div className="mt-3 space-y-2">
              {traffic.locations.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-dashed border-[#e4e7ec] p-3 text-xs text-ink-muted">
                  <MapPin className="h-4 w-4 text-brand" />
                  <span>Дані про країну/місто з&apos;являться після нових візитів</span>
                </div>
              ) : (
                traffic.locations.map((loc) => {
                  const isPicked = selectedCity === loc.city;
                  return (
                    <button
                      key={loc.city}
                      type="button"
                      onClick={() => setSelectedCity(isPicked ? null : loc.city)}
                      className={cn(
                        "block w-full cursor-pointer rounded-xl px-2 py-1.5 text-left transition-colors",
                        isPicked ? "bg-brand-soft/60" : "hover:bg-white"
                      )}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                          <MapPin className="h-3.5 w-3.5 text-brand" />
                          {loc.city}
                        </span>
                        <span className="tabular-nums font-semibold text-ink">{loc.count}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#e8ecf4]">
                        <div
                          className="h-full rounded-full bg-[#3d86ff]"
                          style={{ width: `${Math.max(6, (loc.count / maxCity) * 100)}%` }}
                        />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Level 3: Audience, Devices & Weekday Activity (Circles + Bars) */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xs">
          <h3 className="text-sm font-semibold text-ink">Унікальні відвідувачі</h3>
          <p className="mt-0.5 text-xs text-ink-muted">Нові та постійні за {period} дн.</p>
          <div className="mt-5">
            <DonutChart
              primaryPct={traffic.visitorTypes.newPct}
              primaryLabel="Нові"
              primaryCount={traffic.visitorTypes.newCount}
              secondaryLabel="Постійні"
              secondaryCount={traffic.visitorTypes.returningCount}
              centerValue={traffic.uniqueVisitors.total}
              centerTitle="Усього"
            />
          </div>
        </div>

        <div className="rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xs">
          <h3 className="text-sm font-semibold text-ink">Пристрої</h3>
          <p className="mt-0.5 text-xs text-ink-muted">Сеанси за типом пристрою</p>
          <div className="mt-5">
            <DonutChart
              primaryPct={traffic.devices.mobilePct}
              primaryLabel="Мобільний"
              primaryCount={traffic.devices.mobile}
              secondaryLabel="Комп'ютер"
              secondaryCount={traffic.devices.desktop}
              centerValue={traffic.sessions.total}
              centerTitle="Сеанси"
            />
          </div>
        </div>

        <div className="rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xs">
          <h3 className="text-sm font-semibold text-ink">Сеанси за днем тижня</h3>
          <p className="mt-0.5 text-xs text-ink-muted">Активність по днях</p>
          <div className="mt-5 flex h-28 items-end justify-between gap-2">
            {(() => {
              const maxDay = Math.max(1, ...traffic.sessionsByWeekday.map((d) => d.count));
              return traffic.sessionsByWeekday.map((item) => (
                <div
                  key={item.day}
                  className="group flex flex-1 flex-col items-center gap-1"
                  title={`${item.day}: ${item.count} сеансів`}
                >
                  <span className="text-[10px] font-semibold text-ink-muted opacity-0 transition-opacity group-hover:opacity-100 tabular-nums">
                    {item.count}
                  </span>
                  <div className="flex h-16 w-full items-end justify-center">
                    <div
                      className="w-full max-w-[24px] rounded-t-md bg-brand transition-all duration-300 group-hover:bg-brand-hover"
                      style={{
                        height: `${Math.max(item.count > 0 ? 14 : 4, (item.count / maxDay) * 100)}%`,
                        opacity: item.count > 0 ? 1 : 0.2,
                      }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-ink-muted">{item.day}</span>
                </div>
              ));
            })()}
          </div>
        </div>
      </div>

      {/* Level 4: User Journey (Clear, Human-Readable & Clickable) */}
      <div className="rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xs">
        <h2 className="text-base font-semibold text-ink">Шлях відвідувачів по сайту</h2>
        <p className="mt-0.5 text-xs text-ink-muted">
          Як пацієнти переглядають сторінки за перші 4 кроки — натисніть на сторінку, щоб відкрити її
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {traffic.journeySteps.map((stepData, idx) => {
            const meta = JOURNEY_STEP_META[idx] ?? {
              title: `Крок ${stepData.step}`,
              hint: "",
            };
            return (
              <div
                key={stepData.step}
                className="rounded-2xl border border-[#e4e7ec] bg-[#fcfcfd] p-4"
              >
                <div className="flex items-start justify-between gap-2 border-b border-[#eef0f3] pb-2.5">
                  <div>
                    <p className="text-xs font-semibold text-ink">{meta.title}</p>
                    <p className="text-[11px] text-ink-muted">{meta.hint}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-ink-secondary ring-1 ring-[#e4e7ec] tabular-nums">
                    {stepData.totalSessions} сеанс.
                  </span>
                </div>

                {stepData.items.length === 0 ? (
                  <p className="py-5 text-center text-[11px] text-ink-muted">Немає переходів</p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {stepData.items.map((item) => {
                      const lbl = formatPageLabel(item.path);
                      return (
                        <Link
                          key={item.path}
                          href={item.path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group block space-y-1 rounded-lg p-1 -mx-1 transition-colors hover:bg-white"
                          title={`Відкрити ${item.path}`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-medium text-ink group-hover:text-brand">
                              {lbl.title}
                            </span>
                            <span className="shrink-0 font-semibold text-ink tabular-nums">
                              {item.pct}%
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-[#e8ecf4]">
                            <div
                              className="h-full rounded-full bg-brand transition-all duration-300"
                              style={{ width: `${Math.max(8, item.pct)}%` }}
                            />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Level 5: Engagement & Popular Pages */}
      <div className="rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-ink">Залучення відвідувачів</h2>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* 1. Найбільш відвідувані сторінки */}
          <div className="rounded-2xl border border-[#e4e7ec] bg-[#fcfcfd] p-4">
            <p className="text-sm font-semibold text-ink">Найпопулярніші сторінки</p>
            <div className="mt-4 space-y-3">
              {traffic.topPages.length === 0 ? (
                <p className="text-xs text-ink-muted">Поки що немає переглядів сторінок.</p>
              ) : (
                traffic.topPages.map((p) => {
                  const lbl = formatPageLabel(p.path);
                  return (
                    <Link
                      key={p.path}
                      href={p.path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block rounded-lg p-1 -mx-1 transition-colors hover:bg-white"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-ink group-hover:text-brand">
                          {lbl.title}
                        </span>
                        <span className="shrink-0 tabular-nums font-semibold text-ink">
                          {p.count}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#e8ecf4]">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${Math.max(5, (p.count / maxPage) * 100)}%` }}
                        />
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </div>

          {/* 2. Статистика залучення */}
          <div className="rounded-2xl border border-[#e4e7ec] bg-[#fcfcfd] p-4">
            <p className="text-sm font-semibold text-ink">Статистика залучення</p>
            <div className="mt-4 divide-y divide-[#eef1f6]">
              <div className="flex items-center justify-between py-3">
                <span className="inline-flex items-center gap-2 text-xs text-ink-secondary">
                  <FileText className="h-4 w-4 text-ink-muted" />
                  Сер. к-сть сторінок за сеанс
                </span>
                <span className="text-sm font-semibold tabular-nums text-ink">
                  {traffic.engagement.avgPagesPerSession}
                </span>
              </div>

              <div className="flex items-center justify-between py-3">
                <span className="inline-flex items-center gap-2 text-xs text-ink-secondary">
                  <Clock className="h-4 w-4 text-ink-muted" />
                  Сер. тривалість сеансу
                </span>
                <span className="text-sm font-semibold tabular-nums text-ink">
                  {formatDuration(traffic.engagement.avgDurationSec)}
                </span>
              </div>

              <div className="flex items-center justify-between py-3">
                <span className="inline-flex items-center gap-2 text-xs text-ink-secondary">
                  <Users className="h-4 w-4 text-ink-muted" />
                  Показник відмов
                </span>
                <span className="text-sm font-semibold tabular-nums text-ink">
                  {traffic.engagement.bounceRatePct}%
                </span>
              </div>

              <div className="flex items-center justify-between py-3">
                <span className="inline-flex items-center gap-2 text-xs text-ink-secondary">
                  <Eye className="h-4 w-4 text-ink-muted" />
                  Конверсія у заявки
                </span>
                <span className="text-sm font-semibold tabular-nums text-brand">
                  {conversionRate}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Відстеження натискань кнопок */}
          <div className="rounded-2xl border border-[#e4e7ec] bg-[#fcfcfd] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink">Натискання кнопок</p>
              <MousePointerClick className="h-4 w-4 text-brand" />
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">
              Усього кліків зв&apos;язку: {traffic.contactClicks.total}
            </p>
            <div className="mt-4 space-y-2.5">
              {traffic.topClicks.length === 0 ? (
                <p className="text-xs text-ink-muted">Поки що немає зафіксованих натискань.</p>
              ) : (
                traffic.topClicks.map((c) => (
                  <div
                    key={c.label}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#e4e7ec] bg-white px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium text-ink">{c.label}</span>
                    <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-0.5 font-semibold tabular-nums text-brand">
                      {c.count}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Level 6: Заявки за формами сайту (3 реальні канали, без лінків) */}
      <div className="rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-brand" />
          <h2 className="text-lg font-semibold text-ink">Заявки за формами сайту</h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(["home_form", "contact_page", "floating_drawer"] as const).map((srcKey) => {
            const count =
              analytics.bySource.find((item) => item.source === srcKey)?.count ?? 0;
            return (
              <div
                key={srcKey}
                className="rounded-2xl border border-[#e4e7ec] bg-[#f9fafb] p-4"
              >
                <p className="text-xs font-medium text-ink-muted">
                  {SOURCE_LABELS_UK[srcKey]}
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{count}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
