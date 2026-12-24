import { randomUUID } from "crypto";
import { readFile, writeFile } from "fs/promises";
import path from "path";
import type { AutoReplySettings, ClinicStore, LeadMessage, SiteEvent } from "@/lib/types";
import { getPool, isPostgresConfigured } from "@/lib/db/pg-pool";

const STORE_PATH = path.join(process.cwd(), "data", "venom-store.json");

export const DEFAULT_AUTO_REPLY: AutoReplySettings = {
  enabled: true,
  subject: "Дякуємо за звернення до медичного центру VenOM",
  message:
    "Вітаємо! Ми отримали вашу заявку. Адміністратор медичного центру VenOM зв'яжеться з вами найближчим часом для підтвердження зручного часу.",
  sendEmail: true,
};

let pgReadyPromise: Promise<void> | null = null;

async function ensurePgTables(): Promise<void> {
  if (!isPostgresConfigured()) return;
  if (!pgReadyPromise) {
    pgReadyPromise = (async () => {
      const pool = getPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS site_events (
          id TEXT PRIMARY KEY,
          session_id TEXT NOT NULL,
          visitor_id TEXT NOT NULL,
          event_type TEXT NOT NULL,
          path TEXT NOT NULL,
          referrer_source TEXT NOT NULL DEFAULT 'direct',
          city TEXT NOT NULL DEFAULT 'Дрогобич',
          label TEXT,
          duration_sec INT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_site_events_created_at ON site_events(created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_site_events_type ON site_events(event_type);
        ALTER TABLE leads ADD COLUMN IF NOT EXISTS messages JSONB NOT NULL DEFAULT '[]'::jsonb;
      `);
    })();
  }
  await pgReadyPromise;
}

async function readJsonStore(): Promise<ClinicStore | null> {
  try {
    const raw = await readFile(STORE_PATH, "utf8");
    return JSON.parse(raw) as ClinicStore;
  } catch {
    return null;
  }
}

async function writeJsonStore(store: ClinicStore): Promise<void> {
  await writeFile(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
}

export async function recordSiteEvent(
  event: Omit<SiteEvent, "id" | "createdAt">
): Promise<void> {
  const fullEvent: SiteEvent = {
    ...event,
    id: `evt-${randomUUID().slice(0, 12)}`,
    createdAt: new Date().toISOString(),
  };

  if (isPostgresConfigured()) {
    await ensurePgTables();
    const pool = getPool();
    await pool.query(
      `INSERT INTO site_events (id, session_id, visitor_id, event_type, path, referrer_source, city, label, duration_sec, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        fullEvent.id,
        fullEvent.sessionId,
        fullEvent.visitorId,
        fullEvent.eventType,
        fullEvent.path,
        fullEvent.referrerSource,
        fullEvent.city,
        fullEvent.label ?? null,
        fullEvent.durationSec ?? null,
        fullEvent.createdAt,
      ]
    );
    return;
  }

  const store = await readJsonStore();
  if (!store) return;
  const list = store.siteEvents ?? [];
  list.push(fullEvent);
  // Keep latest 5000 events in JSON fallback
  store.siteEvents = list.slice(-5000);
  await writeJsonStore(store);
}

export async function listSiteEvents(days = 30): Promise<SiteEvent[]> {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  if (isPostgresConfigured()) {
    await ensurePgTables();
    const pool = getPool();
    const { rows } = await pool.query<{
      id: string;
      session_id: string;
      visitor_id: string;
      event_type: SiteEvent["eventType"];
      path: string;
      referrer_source: SiteEvent["referrerSource"];
      city: string;
      label: string | null;
      duration_sec: number | null;
      created_at: Date | string;
    }>(
      `SELECT id, session_id, visitor_id, event_type, path, referrer_source, city, label, duration_sec, created_at
       FROM site_events
       WHERE created_at >= $1
       ORDER BY created_at ASC`,
      [since]
    );

    return rows.map((r: {
      id: string;
      session_id: string;
      visitor_id: string;
      event_type: SiteEvent["eventType"];
      path: string;
      referrer_source: SiteEvent["referrerSource"];
      city: string;
      label: string | null;
      duration_sec: number | null;
      created_at: Date | string;
    }) => ({
      id: r.id,
      sessionId: r.session_id,
      visitorId: r.visitor_id,
      eventType: r.event_type,
      path: r.path,
      referrerSource: r.referrer_source,
      city: r.city,
      label: r.label ?? undefined,
      durationSec: r.duration_sec ?? undefined,
      createdAt:
        r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    }));
  }

  const store = await readJsonStore();
  const events = store?.siteEvents ?? [];
  return events.filter((e) => e.createdAt >= since);
}

export async function getAutoReplySettings(): Promise<AutoReplySettings> {
  if (isPostgresConfigured()) {
    await ensurePgTables();
    const pool = getPool();
    const { rows } = await pool.query<{ data: Record<string, unknown> }>(
      "SELECT data FROM clinic_settings WHERE id = 'auto_reply'"
    );
    if (rows[0]?.data) {
      return { ...DEFAULT_AUTO_REPLY, ...(rows[0].data as Partial<AutoReplySettings>) };
    }
    return DEFAULT_AUTO_REPLY;
  }

  const store = await readJsonStore();
  return store?.autoReply ? { ...DEFAULT_AUTO_REPLY, ...store.autoReply } : DEFAULT_AUTO_REPLY;
}

export async function saveAutoReplySettings(
  settings: AutoReplySettings
): Promise<AutoReplySettings> {
  if (isPostgresConfigured()) {
    await ensurePgTables();
    const pool = getPool();
    await pool.query(
      `INSERT INTO clinic_settings (id, data, updated_at)
       VALUES ('auto_reply', $1::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
      [JSON.stringify(settings)]
    );
    return settings;
  }

  const store = await readJsonStore();
  if (store) {
    store.autoReply = settings;
    await writeJsonStore(store);
  }
  return settings;
}

export async function getLeadMessages(leadId: string): Promise<LeadMessage[]> {
  if (isPostgresConfigured()) {
    await ensurePgTables();
    const pool = getPool();
    const { rows } = await pool.query<{ messages: LeadMessage[] }>(
      "SELECT messages FROM leads WHERE id = $1",
      [leadId]
    );
    return Array.isArray(rows[0]?.messages) ? rows[0].messages : [];
  }

  const store = await readJsonStore();
  const lead = store?.leads.find((l) => l.id === leadId);
  return lead?.messages ?? [];
}

export async function appendLeadMessage(
  leadId: string,
  msg: Omit<LeadMessage, "id" | "createdAt">
): Promise<LeadMessage[]> {
  const entry: LeadMessage = {
    ...msg,
    id: `msg-${randomUUID().slice(0, 10)}`,
    createdAt: new Date().toISOString(),
  };

  if (isPostgresConfigured()) {
    await ensurePgTables();
    const pool = getPool();
    const current = await getLeadMessages(leadId);
    const next = [...current, entry];
    await pool.query(
      "UPDATE leads SET messages = $2::jsonb, updated_at = NOW() WHERE id = $1",
      [leadId, JSON.stringify(next)]
    );
    return next;
  }

  const store = await readJsonStore();
  if (!store) return [entry];
  const lead = store.leads.find((l) => l.id === leadId);
  if (!lead) return [entry];
  lead.messages = [...(lead.messages ?? []), entry];
  lead.updatedAt = new Date().toISOString();
  await writeJsonStore(store);
  return lead.messages;
}
