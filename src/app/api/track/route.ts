import { NextResponse } from "next/server";
import { recordSiteEvent } from "@/lib/tracking-store";
import type { SiteEventType, TrafficSource } from "@/lib/types";

type GeoInfo = {
  city: string;
  country?: string;
  lat?: number;
  lng?: number;
};

const IP_GEO_CACHE = new Map<string, { data: GeoInfo; expiresAt: number }>();

const TIMEZONE_FALLBACK: Record<string, GeoInfo> = {
  "Europe/Kyiv": { city: "Україна", country: "UA", lat: 49.0, lng: 31.0 },
  "Europe/Kiev": { city: "Україна", country: "UA", lat: 49.0, lng: 31.0 },
  "Europe/Warsaw": { city: "Польща", country: "PL", lat: 52.23, lng: 21.01 },
  "Europe/Berlin": { city: "Німеччина", country: "DE", lat: 52.52, lng: 13.4 },
  "Europe/Prague": { city: "Чехія", country: "CZ", lat: 50.08, lng: 14.43 },
  "Europe/London": { city: "Велика Британія", country: "GB", lat: 51.5, lng: -0.12 },
  "Europe/Paris": { city: "Франція", country: "FR", lat: 48.85, lng: 2.35 },
  "Europe/Madrid": { city: "Іспанія", country: "ES", lat: 40.42, lng: -3.7 },
  "Europe/Rome": { city: "Італія", country: "IT", lat: 41.9, lng: 12.49 },
  "America/New_York": { city: "США (Схід)", country: "US", lat: 40.71, lng: -74.0 },
  "America/Los_Angeles": { city: "США (Захід)", country: "US", lat: 34.05, lng: -118.24 },
  "America/Toronto": { city: "Канада", country: "CA", lat: 43.65, lng: -79.38 },
};

function detectTrafficSource(referrer: string | undefined, host: string | null): TrafficSource {
  if (!referrer) return "direct";
  const lower = referrer.toLowerCase();
  if (host && lower.includes(host.toLowerCase())) return "direct";

  // AI platforms
  if (lower.includes("chatgpt.com") || lower.includes("chat.openai.com") || lower.includes("openai.com")) {
    return "chatgpt";
  }
  if (lower.includes("perplexity.ai")) return "perplexity";
  if (lower.includes("claude.ai") || lower.includes("anthropic.com")) return "claude";
  if (lower.includes("gemini.google.com") || lower.includes("bard.google.com")) return "gemini";

  // Search engines
  if (lower.includes("google.") || lower.includes("android-app://com.google.android.googlequicksearchbox")) {
    return "google";
  }
  if (lower.includes("bing.com")) return "bing";

  // Social & messengers
  if (lower.includes("instagram.") || lower.includes("l.instagram")) return "instagram";
  if (lower.includes("facebook.") || lower.includes("fb.") || lower.includes("l.facebook")) {
    return "facebook";
  }
  if (lower.includes("t.me") || lower.includes("telegram.")) return "telegram";
  if (lower.includes("viber.")) return "viber";

  return "other";
}

function isPrivateIp(ip: string): boolean {
  const clean = ip.replace(/^::ffff:/, "");
  return (
    clean === "127.0.0.1" ||
    clean === "::1" ||
    clean === "localhost" ||
    clean.startsWith("10.") ||
    clean.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(clean)
  );
}

function extractClientIp(request: Request): string | null {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || null;
}

async function lookupPublicIpGeo(ip: string): Promise<GeoInfo | null> {
  const cacheKey = ip || "__self__";
  const cached = IP_GEO_CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1400);
    const endpoint = ip
      ? `https://ipwho.is/${encodeURIComponent(ip)}`
      : "https://ipwho.is/";
    const res = await fetch(endpoint, {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    const json = (await res.json()) as {
      success?: boolean;
      city?: string;
      country?: string;
      country_code?: string;
      latitude?: number;
      longitude?: number;
    };
    if (!json.success) return null;

    const cityPart = json.city?.trim();
    const countryPart = json.country?.trim() || json.country_code?.trim();
    const label = [cityPart, countryPart].filter(Boolean).join(", ") || "Невідомо";
    const info: GeoInfo = {
      city: label,
      country: json.country_code,
      lat: typeof json.latitude === "number" ? json.latitude : undefined,
      lng: typeof json.longitude === "number" ? json.longitude : undefined,
    };

    const ttlMs = ip ? 24 * 60 * 60 * 1000 : 10 * 60 * 1000;
    IP_GEO_CACHE.set(cacheKey, { data: info, expiresAt: Date.now() + ttlMs });
    return info;
  } catch {
    return null;
  }
}

function decodeHeaderValue(val: string | null): string | null {
  if (!val) return null;
  try {
    return decodeURIComponent(val).trim();
  } catch {
    return val.trim();
  }
}

async function resolveGeo(request: Request, timezone?: string): Promise<GeoInfo> {
  const headerCity = decodeHeaderValue(
    request.headers.get("x-vercel-ip-city") ||
      request.headers.get("cf-ipcity") ||
      request.headers.get("x-geo-city")
  );
  const headerCountry = decodeHeaderValue(
    request.headers.get("x-vercel-ip-country") ||
      request.headers.get("cf-ipcountry") ||
      request.headers.get("x-geo-country")
  );
  const rawLat = Number(
    request.headers.get("x-vercel-ip-latitude") || request.headers.get("cf-iplatitude")
  );
  const rawLng = Number(
    request.headers.get("x-vercel-ip-longitude") || request.headers.get("cf-iplongitude")
  );

  if (headerCity) {
    return {
      city: headerCountry ? `${headerCity}, ${headerCountry}` : headerCity,
      country: headerCountry ?? undefined,
      lat: Number.isFinite(rawLat) ? rawLat : undefined,
      lng: Number.isFinite(rawLng) ? rawLng : undefined,
    };
  }

  const clientIp = extractClientIp(request);
  if (clientIp && !isPrivateIp(clientIp)) {
    const lookedUp = await lookupPublicIpGeo(clientIp);
    if (lookedUp) return lookedUp;
  } else {
    const selfLookedUp = await lookupPublicIpGeo("");
    if (selfLookedUp) return selfLookedUp;
  }

  if (timezone && TIMEZONE_FALLBACK[timezone]) {
    return TIMEZONE_FALLBACK[timezone];
  }

  if (timezone && timezone.includes("/")) {
    const region = timezone.split("/").pop()?.replace(/_/g, " ");
    if (region) return { city: region };
  }

  return { city: "Невизначено" };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      sessionId?: string;
      visitorId?: string;
      eventType?: SiteEventType;
      path?: string;
      referrer?: string;
      timezone?: string;
      label?: string;
      durationSec?: number;
    } | null;

    if (!body?.sessionId || !body?.visitorId || !body?.path) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const allowedTypes = new Set<SiteEventType>(["pageview", "contact_click", "cta_click"]);
    const eventType: SiteEventType = allowedTypes.has(body.eventType as SiteEventType)
      ? (body.eventType as SiteEventType)
      : "pageview";

    const host = request.headers.get("host");
    const ua = request.headers.get("user-agent") ?? "";
    const device: "mobile" | "desktop" = /mobile|android|iphone|ipad|ipod/i.test(ua)
      ? "mobile"
      : "desktop";
    const geo = await resolveGeo(request, body.timezone);

    await recordSiteEvent({
      sessionId: String(body.sessionId).slice(0, 64),
      visitorId: String(body.visitorId).slice(0, 64),
      eventType,
      path: String(body.path).slice(0, 200),
      referrerSource: detectTrafficSource(body.referrer, host),
      city: geo.city.slice(0, 80),
      country: geo.country?.slice(0, 16),
      lat: geo.lat,
      lng: geo.lng,
      device,
      label: body.label ? String(body.label).slice(0, 120) : undefined,
      durationSec:
        typeof body.durationSec === "number" && body.durationSec > 0
          ? Math.min(3600, Math.round(body.durationSec))
          : undefined,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
