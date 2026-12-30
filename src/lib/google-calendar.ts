import { createSign } from "crypto";
import type { CalendarAppointment } from "@/lib/types";

const DEFAULT_TIMEZONE = process.env.GOOGLE_CALENDAR_TIMEZONE || "Europe/Kyiv";
const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar";

type ServiceAccountCreds = {
  clientEmail: string;
  privateKey: string;
};

type TokenCache = {
  accessToken: string;
  expiresAt: number;
};

let tokenCache: TokenCache | null = null;

function readServiceAccountCreds(): ServiceAccountCreds | null {
  const rawJson = process.env.GOOGLE_SERVICE_ACCOUNT_KEY?.trim();
  if (rawJson) {
    try {
      const decoded = rawJson.startsWith("{")
        ? rawJson
        : Buffer.from(rawJson, "base64").toString("utf8");
      const parsed = JSON.parse(decoded) as {
        client_email?: string;
        private_key?: string;
      };
      if (parsed.client_email && parsed.private_key) {
        return {
          clientEmail: parsed.client_email,
          privateKey: parsed.private_key.replace(/\\n/g, "\n"),
        };
      }
    } catch {
      return null;
    }
  }

  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim();
  if (clientEmail && privateKey) {
    return {
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, "\n"),
    };
  }

  return null;
}

export function getGoogleCalendarId(): string | null {
  const raw = process.env.GOOGLE_CALENDAR_ID?.trim();
  if (!raw) return null;
  let id = raw;
  try {
    if (id.includes("%40")) id = decodeURIComponent(id);
  } catch {
    id = id.replace(/%40/gi, "@");
  }
  const ampIdx = id.indexOf("&");
  if (ampIdx !== -1) id = id.slice(0, ampIdx);
  return id.trim() || null;
}

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(getGoogleCalendarId() && readServiceAccountCreds());
}

export function getGoogleCalendarStatus(): {
  connected: boolean;
  calendarId: string | null;
  timezone: string;
} {
  const calendarId = getGoogleCalendarId();
  return {
    connected: isGoogleCalendarConfigured(),
    calendarId: calendarId ? maskCalendarId(calendarId) : null,
    timezone: DEFAULT_TIMEZONE,
  };
}

function maskCalendarId(id: string): string {
  if (id.length <= 16) return id;
  return `${id.slice(0, 8)}…${id.slice(-8)}`;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

async function getAccessToken(): Promise<string | null> {
  const creds = readServiceAccountCreds();
  if (!creds) return null;

  if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) {
    return tokenCache.accessToken;
  }

  try {
    const now = Math.floor(Date.now() / 1000);
    const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
    const payload = base64UrlEncode(
      JSON.stringify({
        iss: creds.clientEmail,
        scope: CALENDAR_SCOPE,
        aud: "https://oauth2.googleapis.com/token",
        iat: now,
        exp: now + 3600,
      })
    );
    const signingInput = `${header}.${payload}`;
    const signer = createSign("RSA-SHA256");
    signer.update(signingInput);
    signer.end();
    const signature = base64UrlEncode(signer.sign(creds.privateKey));
    const jwt = `${signingInput}.${signature}`;

    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: jwt,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error(`Google Calendar OAuth error (${res.status}):`, errText);
      return null;
    }
    const data = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) return null;

    tokenCache = {
      accessToken: data.access_token,
      expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
    };
    return tokenCache.accessToken;
  } catch (err) {
    console.error("Google Calendar auth failed:", err);
    return null;
  }
}

export type BusyInterval = {
  startMs: number;
  endMs: number;
};

export async function listGoogleBusySlots(date: string): Promise<BusyInterval[]> {
  const calendarId = getGoogleCalendarId();
  if (!calendarId || !isGoogleCalendarConfigured()) return [];

  const token = await getAccessToken();
  if (!token) return [];

  try {
    const timeMin = `${date}T00:00:00Z`;
    const timeMax = `${date}T23:59:59Z`;

    const res = await fetch("https://www.googleapis.com/calendar/v3/freeBusy", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        timeMin,
        timeMax,
        timeZone: DEFAULT_TIMEZONE,
        items: [{ id: calendarId }],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error(`Google Calendar freeBusy error (${res.status}):`, errText);
      return [];
    }
    const data = (await res.json()) as {
      calendars?: Record<string, { busy?: Array<{ start: string; end: string }> }>;
    };
    const busy = data.calendars?.[calendarId]?.busy ?? [];
    return busy
      .map((b) => ({
        startMs: new Date(b.start).getTime(),
        endMs: new Date(b.end).getTime(),
      }))
      .filter((b) => Number.isFinite(b.startMs) && Number.isFinite(b.endMs));
  } catch (err) {
    console.error("Google Calendar freeBusy failed:", err);
    return [];
  }
}

function buildEventPayload(appointment: CalendarAppointment) {
  const statusLabel =
    appointment.status === "completed"
      ? "Завершено"
      : appointment.status === "cancelled"
        ? "Скасовано"
        : "Записано";

  const lines = [
    `Медичний центр «ВенОм»`,
    `Статус: ${statusLabel}`,
    `────────────────────`,
    `Пацієнт: ${appointment.patientName}`,
    `Телефон: ${appointment.phone}`,
    appointment.email ? `Email: ${appointment.email}` : null,
    `Послуга: ${appointment.serviceName}`,
    `Тривалість: ${appointment.durationMin} хв`,
    appointment.doctorName ? `Лікар: ${appointment.doctorName}` : null,
    appointment.priceUah > 0 ? `Вартість: ${appointment.priceUah} грн` : null,
    appointment.notes ? `Коментар: ${appointment.notes}` : null,
  ].filter(Boolean);

  return {
    summary: `${appointment.serviceName} — ${appointment.patientName}`,
    location: "Медичний центр «ВенОм»",
    description: lines.join("\n"),
    start: {
      dateTime: `${appointment.date}T${appointment.startTime}:00`,
      timeZone: DEFAULT_TIMEZONE,
    },
    end: {
      dateTime: `${appointment.date}T${appointment.endTime}:00`,
      timeZone: DEFAULT_TIMEZONE,
    },
  };
}

let lastGoogleError: string | null = null;

export function getLastGoogleCalendarError(): string | null {
  return lastGoogleError;
}

export async function createGoogleCalendarEvent(
  appointment: CalendarAppointment
): Promise<string | null> {
  lastGoogleError = null;
  const calendarId = getGoogleCalendarId();
  if (!calendarId || !isGoogleCalendarConfigured()) return null;

  const token = await getAccessToken();
  if (!token) {
    lastGoogleError = "Не вдалося отримати токен доступу Google Service Account.";
    return null;
  }

  try {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildEventPayload(appointment)),
      }
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error(`Google Calendar create event error (${res.status}):`, errText);
      if (res.status === 404) {
        lastGoogleError =
          "Календар не знайдено (404). Перевірте GOOGLE_CALENDAR_ID та надайте сервісному акаунту (client_email) доступ «Вносити зміни до подій» у налаштуваннях Google Календаря.";
      } else if (res.status === 403) {
        lastGoogleError =
          "Недостатньо прав (403). Переконайтеся, що Google Calendar API увімкнено в Google Cloud і сервісний акаунт має права редагування.";
      } else {
        lastGoogleError = `Google Calendar API (${res.status}): ${errText.slice(0, 180)}`;
      }
      return null;
    }
    const data = (await res.json()) as { id?: string };
    return data.id ?? null;
  } catch (err) {
    console.error("Google Calendar create event failed:", err);
    lastGoogleError = err instanceof Error ? err.message : "Помилка запиту до Google Calendar.";
    return null;
  }
}

export async function updateGoogleCalendarEvent(
  eventId: string,
  appointment: CalendarAppointment
): Promise<boolean> {
  const calendarId = getGoogleCalendarId();
  if (!calendarId || !isGoogleCalendarConfigured() || !eventId) return false;

  const token = await getAccessToken();
  if (!token) return false;

  try {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildEventPayload(appointment)),
      }
    );
    return res.ok;
  } catch (err) {
    console.error("Google Calendar update event failed:", err);
    return false;
  }
}

export async function deleteGoogleCalendarEvent(eventId: string): Promise<boolean> {
  const calendarId = getGoogleCalendarId();
  if (!calendarId || !isGoogleCalendarConfigured() || !eventId) return false;

  const token = await getAccessToken();
  if (!token) return false;

  try {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return res.ok || res.status === 404;
  } catch (err) {
    console.error("Google Calendar delete event failed:", err);
    return false;
  }
}
