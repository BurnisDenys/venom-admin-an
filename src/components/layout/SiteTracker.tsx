"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

function getOrCreateId(storage: Storage, key: string): string {
  try {
    let val = storage.getItem(key);
    if (!val) {
      val =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      storage.setItem(key, val);
    }
    return val;
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

function sendTrack(payload: Record<string, unknown>) {
  const body = JSON.stringify(payload);
  if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon("/api/track", blob)) return;
  }
  fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => undefined);
}

export function SiteTracker() {
  const pathname = usePathname();
  const enteredAtRef = useRef<number>(Date.now());
  const lastPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    const visitorId = getOrCreateId(window.localStorage, "venom_vid");
    const sessionId = getOrCreateId(window.sessionStorage, "venom_sid");

    // Send duration for previous page if applicable
    if (lastPathRef.current && lastPathRef.current !== pathname) {
      const durationSec = Math.round((Date.now() - enteredAtRef.current) / 1000);
      if (durationSec >= 2) {
        sendTrack({
          sessionId,
          visitorId,
          eventType: "pageview",
          path: lastPathRef.current,
          durationSec,
        });
      }
    }

    enteredAtRef.current = Date.now();
    lastPathRef.current = pathname;

    sendTrack({
      sessionId,
      visitorId,
      eventType: "pageview",
      path: pathname,
      referrer: document.referrer || undefined,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || undefined,
    });
    const sendCurrentDuration = () => {
      if (!lastPathRef.current) return;
      const durationSec = Math.round((Date.now() - enteredAtRef.current) / 1000);
      if (durationSec >= 2) {
        sendTrack({
          sessionId,
          visitorId,
          eventType: "pageview",
          path: lastPathRef.current,
          durationSec,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || undefined,
        });
        enteredAtRef.current = Date.now();
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        sendCurrentDuration();
      }
    };

    window.addEventListener("pagehide", sendCurrentDuration);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", sendCurrentDuration);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pathname]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const clickable = target.closest("a, button");
      if (!clickable) return;

      const href = clickable.getAttribute("href") ?? "";
      const text = (clickable.textContent ?? "").trim().slice(0, 80);
      const isContactAction =
        href.startsWith("tel:") ||
        href.startsWith("mailto:") ||
        href.includes("t.me") ||
        href.includes("viber:") ||
        href.includes("#booking") ||
        href.includes("#direction-booking") ||
        href === "/book-appointment" ||
        text.includes("Записатись") ||
        text.includes("Швидкий запис");

      if (!isContactAction) return;

      const visitorId = getOrCreateId(window.localStorage, "venom_vid");
      const sessionId = getOrCreateId(window.sessionStorage, "venom_sid");

      sendTrack({
        sessionId,
        visitorId,
        eventType: "contact_click",
        path: window.location.pathname,
        label: text || href || "Кнопка зв'язку",
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || undefined,
      });
    };

    document.addEventListener("click", handleClick, { passive: true });
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
}
