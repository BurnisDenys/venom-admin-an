"use client";

import { useState } from "react";
import {
  Activity,
  BarChart3,
  Clock,
  Eye,
  FileText,
  MapPin,
  MousePointerClick,
  Users,
} from "lucide-react";
import { WorldSessionMap } from "@/components/admin/WorldSessionMap";
import type { AnalyticsPeriodDays, AnalyticsSummary } from "@/lib/db";
import type { SiteTrafficAnalytics } from "@/lib/site-analytics";
import { cn } from "@/lib/utils";

function formatDuration(sec: number): string {
  if (sec <= 0) return "0 с";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s} с`;
  return `${m} хв ${s} с`;
}

function SessionsAreaChart({
  data,
}: {
  data: { date: string; label: string; sessions: number; visitors: number }[];
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center text-xs text-ink-muted">
        Ще недостатньо даних для графіка
      </div>
    );
  }

  const width = 360;
  const height = 140;
  const padX = 8;
  const padY = 12;
  const maxVal = Math.max(1, ...data.map((d) => d.sessions));

  const points = data.map((d, i) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (i / (data.length - 1)) * (width - padX * 2);
    const y = height - padY - (d.sessions / maxVal) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${
    height - padY
  } L ${points[0].x.toFixed(1)} ${height - padY} Z`;

  const stepLabel = Math.max(1, Math.floor(points.length / 4));

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-40 w-full overflow-visible">
        <defs>
          <linearGradient id="venomAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0b63f6" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0b63f6" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = height - padY - ratio * (height - padY * 2);
          return (
            <line
              key={ratio}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="#eef1f6"
              strokeWidth="1"
            />
          );
        })}

        <path d={areaPath} fill="url(#venomAreaGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke="#0b63f6"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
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

  const changePeriod = async (days: AnalyticsPeriodDays) => {
    if (days === period) return;
    setPeriod(days);
    setLoading(true);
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
      setLoading(false);
    }
  };

  const maxSource = Math.max(1, ...traffic.trafficSources.map((s) => s.count));
  const maxPage = Math.max(1, ...traffic.topPages.map((p) => p.count));
  const maxCity = Math.max(1, ...traffic.locations.map((l) => l.count));

  return (
    <div className="space-y-6">
      {/* Header & Period Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
            Основна аналітика
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-ink sm:text-3xl">
            Аналітика відвідувачів
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Трафік сайту, джерела переходів, популярні сторінки та залучення пацієнтів.
          </p>
        </div>

        <div className="inline-flex items-center rounded-full border border-[#e4e7ec] bg-white p-1">
          {([7, 14, 30] as AnalyticsPeriodDays[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => changePeriod(d)}
              disabled={loading}
              className={cn(
                "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                period === d
                  ? "bg-ink text-white"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              Останні {d} днів
            </button>
          ))}
        </div>
      </div>

      {/* Block 1: Дізнайтеся більше про своїх відвідувачів */}
      <div className="rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">
            Дізнайтеся більше про своїх відвідувачів
          </h2>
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
              Усього за {period} днів: {traffic.sessions.total}
            </p>
            <div className="mt-4">
              <SessionsAreaChart data={traffic.sessionsByDay} />
            </div>
          </div>

          {/* 2. Основні джерела трафіку */}
          <div className="rounded-2xl border border-[#e4e7ec] bg-[#fcfcfd] p-4">
            <p className="text-sm font-semibold text-ink">Основні джерела трафіку</p>
            <p className="mt-0.5 text-xs text-ink-muted">Звідки приходять відвідувачі</p>

            <div className="mt-4 space-y-3.5">
              {traffic.trafficSources.length === 0 ? (
                <p className="text-xs text-ink-muted">Дані з&apos;являться після перших візитів.</p>
              ) : (
                traffic.trafficSources.map((src) => (
                  <div key={src.source}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{src.label}</span>
                      <span className="tabular-nums text-ink-secondary">
                        {src.count} ({src.pct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#e8ecf4]">
                      <div
                        className="h-full rounded-full bg-brand transition-all duration-500"
                        style={{ width: `${Math.max(4, (src.count / maxSource) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 3. Сеанси за розташуванням + карта світу */}
          <div className="rounded-2xl border border-[#e4e7ec] bg-[#fcfcfd] p-4">
            <p className="text-sm font-semibold text-ink">Сеанси за розташуванням</p>
            <p className="mt-0.5 text-xs text-ink-muted">Реальна географія відвідувачів</p>

            <div className="mt-3">
              <WorldSessionMap locations={traffic.locations} />
            </div>

            <div className="mt-3.5 space-y-2.5">
              {traffic.locations.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-dashed border-[#e4e7ec] p-3 text-xs text-ink-muted">
                  <MapPin className="h-4 w-4 text-brand" />
                  <span>Дані про розташування з&apos;являться після нових візитів</span>
                </div>
              ) : (
                traffic.locations.map((loc) => (
                  <div key={loc.city}>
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
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Block 2: Перегляньте залучення відвідувачів (Screenshot 5) */}
      <div className="rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-ink">Перегляньте залучення відвідувачів</h2>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* 1. Найбільш відвідувані сторінки */}
          <div className="rounded-2xl border border-[#e4e7ec] bg-[#fcfcfd] p-4">
            <p className="text-sm font-semibold text-ink">
              Найбільш відвідувані сторінки за сеансами
            </p>
            <div className="mt-4 space-y-3.5">
              {traffic.topPages.length === 0 ? (
                <p className="text-xs text-ink-muted">Поки що немає переглядів сторінок.</p>
              ) : (
                traffic.topPages.map((p) => (
                  <div key={p.path}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-mono text-brand">{p.path}</span>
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
                  </div>
                ))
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
                  {traffic.sessions.total > 0
                    ? `${((analytics.totalLeads / traffic.sessions.total) * 100).toFixed(1)}%`
                    : `${analytics.totalLeads} заявок`}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Відстеження натискань кнопок */}
          <div className="rounded-2xl border border-[#e4e7ec] bg-[#fcfcfd] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink">
                Відстеження натискань кнопок
              </p>
              <MousePointerClick className="h-4 w-4 text-brand" />
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">
              Усього натискань на кнопки запису й зв&apos;язку: {traffic.contactClicks.total}
            </p>

            <div className="mt-4 space-y-2.5">
              {traffic.topClicks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#e4e7ec] p-4 text-center text-xs text-ink-muted">
                  Відстеження активне — тут з&apos;являться найпопулярніші кнопки сайту.
                </div>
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

      {/* Block 3: Заявки по джерелах */}
      <div className="rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-brand" />
          <h2 className="text-lg font-semibold text-ink">Заявки за формами сайту</h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {analytics.bySource.map((item) => (
            <div
              key={item.source}
              className="rounded-2xl border border-[#e4e7ec] bg-[#f9fafb] p-4"
            >
              <p className="text-xs font-medium text-ink-muted">
                {SOURCE_LABELS_UK[item.source] ?? item.source}
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{item.count}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
