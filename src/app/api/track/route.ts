import { NextResponse } from "next/server";
import { recordSiteEvent } from "@/lib/tracking-store";
import type { SiteEventType, TrafficSource } from "@/lib/types";

function detectTrafficSource(referrer: string | undefined, host: string | null): TrafficSource {
  if (!referrer) return "direct";
  const lower = referrer.toLowerCase();
  if (host && lower.includes(host.toLowerCase())) return "direct";
  if (lower.includes("google.")) return "google";
  if (lower.includes("instagram.") || lower.includes("l.instagram")) return "instagram";
  if (lower.includes("facebook.") || lower.includes("fb.") || lower.includes("l.facebook")) {
    return "facebook";
  }
  return "other";
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      sessionId?: string;
      visitorId?: string;
      eventType?: SiteEventType;
      path?: string;
      referrer?: string;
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
    const rawCity =
      request.headers.get("x-vercel-ip-city") ||
      request.headers.get("cf-ipcity") ||
      request.headers.get("x-geo-city");

    let city = "Дрогобич / Україна";
    if (rawCity) {
      try {
        city = decodeURIComponent(rawCity);
      } catch {
        city = rawCity;
      }
    }

    await recordSiteEvent({
      sessionId: String(body.sessionId).slice(0, 64),
      visitorId: String(body.visitorId).slice(0, 64),
      eventType,
      path: String(body.path).slice(0, 200),
      referrerSource: detectTrafficSource(body.referrer, host),
      city: city.slice(0, 80),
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
