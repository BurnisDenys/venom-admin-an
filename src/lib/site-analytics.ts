import type { SiteEvent, TrafficSource } from "@/lib/types";

export type KpiWithTrend = {
  total: number;
  today: number;
  yesterday: number;
  changePct: number;
  sparkline: number[];
};

export type TrafficSourceCategory =
  | "search"
  | "direct"
  | "social"
  | "ai"
  | "messenger"
  | "other";

export type TrafficSourceItem = {
  source: TrafficSource;
  label: string;
  category: TrafficSourceCategory;
  categoryLabel: string;
  count: number;
  pct: number;
  changePct: number;
};

export type SiteTrafficAnalytics = {
  periodDays: number;
  activeLast30Min: number;
  sessions: KpiWithTrend;
  uniqueVisitors: KpiWithTrend;
  contactClicks: KpiWithTrend;
  sessionsByDay: { date: string; label: string; sessions: number; visitors: number }[];
  trafficSources: TrafficSourceItem[];
  locations: { city: string; count: number; lat?: number; lng?: number }[];
  topPages: { path: string; count: number }[];
  topClicks: { label: string; count: number }[];
  engagement: {
    avgPagesPerSession: number;
    avgDurationSec: number;
    bounceRatePct: number;
  };
  devices: {
    mobile: number;
    desktop: number;
    mobilePct: number;
    desktopPct: number;
  };
  visitorTypes: {
    newCount: number;
    returningCount: number;
    newPct: number;
    returningPct: number;
  };
  sessionsByWeekday: { day: string; count: number }[];
  realtime: {
    activeLast30Min: number;
    onlineNow: number;
    recentVisitors: {
      visitorId: string;
      shortId: string;
      city: string;
      device: "mobile" | "desktop";
      path: string;
      lastSeenAt: string;
      isOnline: boolean;
      sourceLabel: string;
    }[];
    topPages30m: { path: string; count: number }[];
    sources30m: { label: string; count: number }[];
    devices30m: { mobile: number; desktop: number };
  };
  journeySteps: Array<{
    step: number;
    totalSessions: number;
    items: { path: string; count: number; pct: number }[];
  }>;
};

const SOURCE_META: Record<
  TrafficSource,
  { label: string; category: TrafficSourceCategory; categoryLabel: string }
> = {
  google: {
    label: "Google (органічний)",
    category: "search",
    categoryLabel: "Пошукові системи",
  },
  bing: {
    label: "Bing (органічний)",
    category: "search",
    categoryLabel: "Пошукові системи",
  },
  direct: {
    label: "Прямий перехід",
    category: "direct",
    categoryLabel: "Прямий перехід",
  },
  instagram: {
    label: "Instagram (органічний)",
    category: "social",
    categoryLabel: "Соцмережі",
  },
  facebook: {
    label: "Facebook (соцмережі)",
    category: "social",
    categoryLabel: "Соцмережі",
  },
  chatgpt: {
    label: "ChatGPT (Платформи ШІ)",
    category: "ai",
    categoryLabel: "Платформи ШІ",
  },
  perplexity: {
    label: "Perplexity (Платформи ШІ)",
    category: "ai",
    categoryLabel: "Платформи ШІ",
  },
  claude: {
    label: "Claude (Платформи ШІ)",
    category: "ai",
    categoryLabel: "Платформи ШІ",
  },
  gemini: {
    label: "Gemini (Платформи ШІ)",
    category: "ai",
    categoryLabel: "Платформи ШІ",
  },
  telegram: {
    label: "Telegram (месенджери)",
    category: "messenger",
    categoryLabel: "Месенджери",
  },
  viber: {
    label: "Viber (месенджери)",
    category: "messenger",
    categoryLabel: "Месенджери",
  },
  other: {
    label: "Інші джерела",
    category: "other",
    categoryLabel: "Інші джерела",
  },
};

const ALL_SOURCES = Object.keys(SOURCE_META) as TrafficSource[];

function formatLocalDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dayKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return formatLocalDayKey(d);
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
  const threeMinAgo = now - 3 * 60 * 1000;
  const thirtyMinAgo = now - 30 * 60 * 1000;
  const nowDate = new Date(now);
  const startOfToday = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate()
  );
  const periodStartDate = new Date(startOfToday);
  periodStartDate.setDate(periodStartDate.getDate() - (periodDays - 1));
  const prevStartDate = new Date(periodStartDate);
  prevStartDate.setDate(prevStartDate.getDate() - periodDays);

  const todayStr = formatLocalDayKey(startOfToday);
  const yesterdayDate = new Date(startOfToday);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = formatLocalDayKey(yesterdayDate);

  const periodStart = periodStartDate.getTime();
  const prevStart = prevStartDate.getTime();

  const activeVisitors = new Set<string>();
  const onlineVisitors = new Set<string>();
  const visitorsBeforePeriod = new Set<string>();
  const currentEvents: SiteEvent[] = [];
  const prevEvents: SiteEvent[] = [];

  for (const e of events) {
    const ts = new Date(e.createdAt).getTime();
    if (ts >= thirtyMinAgo) activeVisitors.add(e.visitorId);
    if (ts >= threeMinAgo) onlineVisitors.add(e.visitorId);
    if (ts >= periodStart) {
      currentEvents.push(e);
    } else {
      visitorsBeforePeriod.add(e.visitorId);
      if (ts >= prevStart) prevEvents.push(e);
    }
  }

  // Build daily buckets for the current period in local calendar days
  const days: string[] = [];
  for (let i = periodDays - 1; i >= 0; i--) {
    const d = new Date(startOfToday);
    d.setDate(d.getDate() - i);
    days.push(formatLocalDayKey(d));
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
  const prevSourceSessions = new Map<TrafficSource, Set<string>>();
  const citySessions = new Map<string, Set<string>>();
  const cityCoords = new Map<string, { lat: number; lng: number }>();
  const pageViews = new Map<string, number>();
  const clickLabels = new Map<string, number>();
  const sessionPageCount = new Map<string, number>();
  const sessionDurations = new Map<string, number>();
  const sessionBounds = new Map<string, { minTs: number; maxTs: number }>();
  const sessionDevices = new Map<string, "mobile" | "desktop">();
  const visitorSessions = new Map<string, Set<string>>();
  const weekdaySessions = Array.from({ length: 7 }, () => new Set<string>());
  const sessionJourneyPaths = new Map<string, string[]>();

  // Realtime 30m structures
  const rtVisitorMap = new Map<
    string,
    {
      visitorId: string;
      city: string;
      device: "mobile" | "desktop";
      path: string;
      lastSeenTs: number;
      lastSeenAt: string;
      sourceLabel: string;
    }
  >();
  const rtPages = new Map<string, number>();
  const rtSources = new Map<TrafficSource, Set<string>>();
  const rtDevices = new Map<string, "mobile" | "desktop">();

  for (const e of prevEvents) {
    prevSessions.add(e.sessionId);
    prevVisitors.add(e.visitorId);
    const pSrcSet = prevSourceSessions.get(e.referrerSource) ?? new Set<string>();
    pSrcSet.add(e.sessionId);
    prevSourceSessions.set(e.referrerSource, pSrcSet);
    if (e.eventType === "contact_click" || e.eventType === "cta_click") prevClicks += 1;
  }

  for (const e of currentEvents) {
    const d = dayKey(e.createdAt);
    const ts = new Date(e.createdAt).getTime();
    totalSessions.add(e.sessionId);
    totalVisitors.add(e.visitorId);

    const vSet = visitorSessions.get(e.visitorId) ?? new Set<string>();
    vSet.add(e.sessionId);
    visitorSessions.set(e.visitorId, vSet);

    const dev = e.device ?? "desktop";
    if (!sessionDevices.has(e.sessionId)) sessionDevices.set(e.sessionId, dev);

    const dayIdx = new Date(ts).getDay();
    weekdaySessions[dayIdx]?.add(e.sessionId);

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
      const jList = sessionJourneyPaths.get(e.sessionId) ?? [];
      if (jList[jList.length - 1] !== e.path) jList.push(e.path);
      sessionJourneyPaths.set(e.sessionId, jList);
    } else if (e.eventType === "contact_click" || e.eventType === "cta_click") {
      totalClicks += 1;
      dailyClicks.set(d, (dailyClicks.get(d) ?? 0) + 1);
      const lbl = e.label?.trim() || "Кнопка зв'язку";
      clickLabels.set(lbl, (clickLabels.get(lbl) ?? 0) + 1);
    }

    if (ts >= thirtyMinAgo) {
      if (e.eventType === "pageview") {
        rtPages.set(e.path, (rtPages.get(e.path) ?? 0) + 1);
      }
      const rtSrcSet = rtSources.get(e.referrerSource) ?? new Set<string>();
      rtSrcSet.add(e.sessionId);
      rtSources.set(e.referrerSource, rtSrcSet);
      if (!rtDevices.has(e.visitorId)) rtDevices.set(e.visitorId, dev);

      const prevVisitor = rtVisitorMap.get(e.visitorId);
      if (!prevVisitor || ts >= prevVisitor.lastSeenTs) {
        rtVisitorMap.set(e.visitorId, {
          visitorId: e.visitorId,
          city: cityName,
          device: dev,
          path: e.path,
          lastSeenTs: ts,
          lastSeenAt: e.createdAt,
          sourceLabel: (SOURCE_META[e.referrerSource] ?? SOURCE_META.other).label,
        });
      }
    }

    if (e.durationSec && e.durationSec > 0) {
      sessionDurations.set(
        e.sessionId,
        (sessionDurations.get(e.sessionId) ?? 0) + e.durationSec
      );
    }

    const bounds = sessionBounds.get(e.sessionId);
    if (!bounds) {
      sessionBounds.set(e.sessionId, { minTs: ts, maxTs: ts });
    } else {
      if (ts < bounds.minTs) bounds.minTs = ts;
      if (ts > bounds.maxTs) bounds.maxTs = ts;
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
  const trafficSources: TrafficSourceItem[] = ALL_SOURCES.map((src) => {
    const count = sourceSessions.get(src)?.size ?? 0;
    const prevCount = prevSourceSessions.get(src)?.size ?? 0;
    const meta = SOURCE_META[src];
    return {
      source: src,
      label: meta.label,
      category: meta.category,
      categoryLabel: meta.categoryLabel,
      count,
      pct: sessionCount > 0 ? Math.round((count / sessionCount) * 100) : 0,
      changePct: pctDiff(count, prevCount),
    };
  })
    .filter((s) => s.count > 0 || s.source === "google" || s.source === "direct")
    .sort((a, b) => b.count - a.count);

  const locations = Array.from(citySessions.entries())
    .filter(([city]) => city !== "Невизначено" && city !== "Дрогобич / Україна")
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

  const durations: number[] = [];
  for (const sid of totalSessions) {
    const explicit = sessionDurations.get(sid) ?? 0;
    const bounds = sessionBounds.get(sid);
    const span = bounds ? Math.min(3600, Math.round((bounds.maxTs - bounds.minTs) / 1000)) : 0;
    const best = Math.max(explicit, span);
    if (best > 0) durations.push(best);
  }
  const avgDurationSec =
    durations.length > 0
      ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      : 0;

  let mobileCount = 0;
  let desktopCount = 0;
  for (const d of sessionDevices.values()) {
    if (d === "mobile") mobileCount += 1;
    else desktopCount += 1;
  }
  const totalDev = mobileCount + desktopCount;
  const mobilePct = totalDev > 0 ? Math.round((mobileCount / totalDev) * 100) : 0;
  const desktopPct = totalDev > 0 ? 100 - mobilePct : 0;

  let newCount = 0;
  let returningCount = 0;
  for (const [vid, sSet] of visitorSessions.entries()) {
    if (visitorsBeforePeriod.has(vid) || sSet.size > 1) returningCount += 1;
    else newCount += 1;
  }
  const totalVis = newCount + returningCount;
  const newPct = totalVis > 0 ? Math.round((newCount / totalVis) * 100) : 0;
  const returningPct = totalVis > 0 ? 100 - newPct : 0;

  const WEEKDAY_LABELS = ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
  const sessionsByWeekday = WEEKDAY_LABELS.map((day, idx) => ({
    day,
    count: weekdaySessions[idx]?.size ?? 0,
  }));

  const recentVisitors = Array.from(rtVisitorMap.values())
    .sort((a, b) => b.lastSeenTs - a.lastSeenTs)
    .slice(0, 6)
    .map((v) => ({
      visitorId: v.visitorId,
      shortId: v.visitorId.replace(/[^a-zA-Z0-9]/g, "").slice(-4).toUpperCase() || "0001",
      city: v.city,
      device: v.device,
      path: v.path,
      lastSeenAt: v.lastSeenAt,
      isOnline: v.lastSeenTs >= threeMinAgo,
      sourceLabel: v.sourceLabel,
    }));

  const topPages30m = Array.from(rtPages.entries())
    .map(([path, count]) => ({ path, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const sources30m = Array.from(rtSources.entries())
    .map(([src, set]) => ({
      label: (SOURCE_META[src] ?? SOURCE_META.other).label,
      count: set.size,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  let rtMobile = 0;
  let rtDesktop = 0;
  for (const d of rtDevices.values()) {
    if (d === "mobile") rtMobile += 1;
    else rtDesktop += 1;
  }

  const journeySteps = [0, 1, 2, 3].map((stepIdx) => {
    const counts = new Map<string, number>();
    let stepTotal = 0;
    for (const paths of sessionJourneyPaths.values()) {
      const p = paths[stepIdx];
      if (!p) continue;
      stepTotal += 1;
      counts.set(p, (counts.get(p) ?? 0) + 1);
    }
    const items = Array.from(counts.entries())
      .map(([path, count]) => ({
        path,
        count,
        pct: stepTotal > 0 ? Math.round((count / stepTotal) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
    return {
      step: stepIdx + 1,
      totalSessions: stepTotal,
      items,
    };
  });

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
    devices: {
      mobile: mobileCount,
      desktop: desktopCount,
      mobilePct,
      desktopPct,
    },
    visitorTypes: {
      newCount,
      returningCount,
      newPct,
      returningPct,
    },
    sessionsByWeekday,
    realtime: {
      activeLast30Min: activeVisitors.size,
      onlineNow: onlineVisitors.size,
      recentVisitors,
      topPages30m,
      sources30m,
      devices30m: { mobile: rtMobile, desktop: rtDesktop },
    },
    journeySteps,
  };
}
