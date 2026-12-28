import type { SiteEvent, TrafficSource } from "@/lib/types";

export type KpiWithTrend = {
  total: number;
  today: number;
  yesterday: number;
  changePct: number;
  sparkline: number[];
};

export type SiteTrafficAnalytics = {
  periodDays: number;
  activeLast30Min: number;
  sessions: KpiWithTrend;
  uniqueVisitors: KpiWithTrend;
  contactClicks: KpiWithTrend;
  sessionsByDay: { date: string; label: string; sessions: number; visitors: number }[];
  trafficSources: { source: TrafficSource; label: string; count: number; pct: number }[];
  locations: { city: string; count: number; lat?: number; lng?: number }[];
  topPages: { path: string; count: number }[];
  topClicks: { label: string; count: number }[];
  engagement: {
    avgPagesPerSession: number;
    avgDurationSec: number;
    bounceRatePct: number;
  };
};

const SOURCE_LABELS: Record<TrafficSource, string> = {
  google: "Google (органічний)",
  direct: "Прямий перехід",
  instagram: "Instagram (органічний)",
  facebook: "Facebook",
  other: "Інші джерела",
};

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

function pctDiff(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

export function computeSiteTrafficAnalytics(
  events: SiteEvent[],
  periodDays: number
): SiteTrafficAnalytics {
  const now = Date.now();
  const thirtyMinAgo = now - 30 * 60 * 1000;
  const todayStr = new Date(now).toISOString().slice(0, 10);
  const yesterdayStr = new Date(now - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const periodStart = now - periodDays * 24 * 60 * 60 * 1000;
  const prevStart = periodStart - periodDays * 24 * 60 * 60 * 1000;

  const activeVisitors = new Set<string>();
  const currentEvents: SiteEvent[] = [];
  const prevEvents: SiteEvent[] = [];

  for (const e of events) {
    const ts = new Date(e.createdAt).getTime();
    if (ts >= thirtyMinAgo) activeVisitors.add(e.visitorId);
    if (ts >= periodStart) currentEvents.push(e);
    else if (ts >= prevStart) prevEvents.push(e);
  }

  // Build daily buckets for the current period
  const days: string[] = [];
  for (let i = periodDays - 1; i >= 0; i--) {
    days.push(new Date(now - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
  }

  const dailySessions = new Map<string, Set<string>>();
  const dailyVisitors = new Map<string, Set<string>>();
  const dailyClicks = new Map<string, number>();

  for (const d of days) {
    dailySessions.set(d, new Set());
    dailyVisitors.set(d, new Set());
    dailyClicks.set(d, 0);
  }

  const totalSessions = new Set<string>();
  const totalVisitors = new Set<string>();
  let totalClicks = 0;

  const prevSessions = new Set<string>();
  const prevVisitors = new Set<string>();
  let prevClicks = 0;

  const sourceSessions = new Map<TrafficSource, Set<string>>();
  const citySessions = new Map<string, Set<string>>();
  const cityCoords = new Map<string, { lat: number; lng: number }>();
  const pageViews = new Map<string, number>();
  const clickLabels = new Map<string, number>();
  const sessionPageCount = new Map<string, number>();
  const sessionDurations = new Map<string, number>();

  for (const e of prevEvents) {
    prevSessions.add(e.sessionId);
    prevVisitors.add(e.visitorId);
    if (e.eventType === "contact_click" || e.eventType === "cta_click") prevClicks += 1;
  }

  for (const e of currentEvents) {
    const d = dayKey(e.createdAt);
    totalSessions.add(e.sessionId);
    totalVisitors.add(e.visitorId);

    dailySessions.get(d)?.add(e.sessionId);
    dailyVisitors.get(d)?.add(e.visitorId);

    const srcSet = sourceSessions.get(e.referrerSource) ?? new Set<string>();
    srcSet.add(e.sessionId);
    sourceSessions.set(e.referrerSource, srcSet);

    const cityName = e.city || "Невизначено";
    const citySet = citySessions.get(cityName) ?? new Set<string>();
    citySet.add(e.sessionId);
    citySessions.set(cityName, citySet);
    if (typeof e.lat === "number" && typeof e.lng === "number" && !cityCoords.has(cityName)) {
      cityCoords.set(cityName, { lat: e.lat, lng: e.lng });
    }

    if (e.eventType === "pageview") {
      pageViews.set(e.path, (pageViews.get(e.path) ?? 0) + 1);
      sessionPageCount.set(e.sessionId, (sessionPageCount.get(e.sessionId) ?? 0) + 1);
    } else if (e.eventType === "contact_click" || e.eventType === "cta_click") {
      totalClicks += 1;
      dailyClicks.set(d, (dailyClicks.get(d) ?? 0) + 1);
      const lbl = e.label?.trim() || "Кнопка зв'язку";
      clickLabels.set(lbl, (clickLabels.get(lbl) ?? 0) + 1);
    }

    if (e.durationSec && e.durationSec > 0) {
      sessionDurations.set(
        e.sessionId,
        Math.max(sessionDurations.get(e.sessionId) ?? 0, e.durationSec)
      );
    }
  }

  const sessionsSpark = days.map((d) => dailySessions.get(d)?.size ?? 0);
  const visitorsSpark = days.map((d) => dailyVisitors.get(d)?.size ?? 0);
  const clicksSpark = days.map((d) => dailyClicks.get(d) ?? 0);

  const sessionsByDay = days.map((d) => {
    const [, m, day] = d.split("-");
    return {
      date: d,
      label: `${day}.${m}`,
      sessions: dailySessions.get(d)?.size ?? 0,
      visitors: dailyVisitors.get(d)?.size ?? 0,
    };
  });

  const sessionCount = totalSessions.size;
  const trafficSources = (["google", "direct", "instagram", "facebook", "other"] as TrafficSource[])
    .map((src) => {
      const count = sourceSessions.get(src)?.size ?? 0;
      return {
        source: src,
        label: SOURCE_LABELS[src],
        count,
        pct: sessionCount > 0 ? Math.round((count / sessionCount) * 100) : 0,
      };
    })
    .filter((s) => s.count > 0 || s.source === "google" || s.source === "direct")
    .sort((a, b) => b.count - a.count);

  const locations = Array.from(citySessions.entries())
    .map(([city, set]) => {
      const coords = cityCoords.get(city);
      return {
        city,
        count: set.size,
        lat: coords?.lat,
        lng: coords?.lng,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const topPages = Array.from(pageViews.entries())
    .map(([path, count]) => ({ path, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const topClicks = Array.from(clickLabels.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const pageCounts = Array.from(sessionPageCount.values());
  const avgPagesPerSession =
    pageCounts.length > 0
      ? Number((pageCounts.reduce((a, b) => a + b, 0) / pageCounts.length).toFixed(1))
      : 0;

  const singlePageSessions = pageCounts.filter((c) => c <= 1).length;
  const bounceRatePct =
    pageCounts.length > 0 ? Math.round((singlePageSessions / pageCounts.length) * 100) : 0;

  const durations = Array.from(sessionDurations.values());
  const avgDurationSec =
    durations.length > 0
      ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      : 0;

  return {
    periodDays,
    activeLast30Min: activeVisitors.size,
    sessions: {
      total: totalSessions.size,
      today: dailySessions.get(todayStr)?.size ?? 0,
      yesterday: dailySessions.get(yesterdayStr)?.size ?? 0,
      changePct: pctDiff(totalSessions.size, prevSessions.size),
      sparkline: sessionsSpark,
    },
    uniqueVisitors: {
      total: totalVisitors.size,
      today: dailyVisitors.get(todayStr)?.size ?? 0,
      yesterday: dailyVisitors.get(yesterdayStr)?.size ?? 0,
      changePct: pctDiff(totalVisitors.size, prevVisitors.size),
      sparkline: visitorsSpark,
    },
    contactClicks: {
      total: totalClicks,
      today: dailyClicks.get(todayStr) ?? 0,
      yesterday: dailyClicks.get(yesterdayStr) ?? 0,
      changePct: pctDiff(totalClicks, prevClicks),
      sparkline: clicksSpark,
    },
    sessionsByDay,
    trafficSources,
    locations,
    topPages,
    topClicks,
    engagement: {
      avgPagesPerSession,
      avgDurationSec,
      bounceRatePct,
    },
  };
}
