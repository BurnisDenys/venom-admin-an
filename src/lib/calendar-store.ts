import { randomUUID } from "crypto";
import { readFile, rename, writeFile } from "fs/promises";
import path from "path";
import { getPool, isPostgresConfigured } from "@/lib/db/pg-pool";
import {
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  updateGoogleCalendarEvent,
  type BusyInterval,
} from "@/lib/google-calendar";
import type {
  AppointmentStatus,
  CalendarAppointment,
  ClinicStore,
  ExpenseCategory,
  MonthlyExpense,
  ServiceItem,
} from "@/lib/types";

const STORE_PATH = path.join(process.cwd(), "data", "venom-store.json");

let writeQueue: Promise<unknown> = Promise.resolve();

function withStoreLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => undefined);
  return next;
}

let pgReadyPromise: Promise<void> | null = null;

async function ensurePgTables(): Promise<void> {
  if (!isPostgresConfigured()) return;
  if (!pgReadyPromise) {
    pgReadyPromise = (async () => {
      const pool = getPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS calendar_appointments (
          id TEXT PRIMARY KEY,
          patient_name TEXT NOT NULL,
          phone TEXT NOT NULL,
          email TEXT,
          service_id TEXT,
          service_name TEXT NOT NULL,
          doctor_id TEXT,
          doctor_name TEXT,
          date TEXT NOT NULL,
          start_time TEXT NOT NULL,
          end_time TEXT NOT NULL,
          duration_min INT NOT NULL DEFAULT 30,
          price_uah INT NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'scheduled',
          manual_status_override BOOLEAN NOT NULL DEFAULT FALSE,
          notes TEXT,
          lead_id TEXT,
          google_event_id TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_calendar_appointments_date ON calendar_appointments(date);

        CREATE TABLE IF NOT EXISTS monthly_expenses (
          id TEXT PRIMARY KEY,
          month TEXT NOT NULL,
          title TEXT NOT NULL,
          category TEXT NOT NULL DEFAULT 'other',
          amount_uah INT NOT NULL DEFAULT 0,
          date TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_monthly_expenses_month ON monthly_expenses(month);
        ALTER TABLE calendar_appointments ADD COLUMN IF NOT EXISTS manual_status_override BOOLEAN NOT NULL DEFAULT FALSE;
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
  const tmpPath = `${STORE_PATH}.${randomUUID().slice(0, 8)}.tmp`;
  await writeFile(tmpPath, JSON.stringify(store, null, 2), "utf8");
  await rename(tmpPath, STORE_PATH);
}

export function enrichAppointmentsWithServicePrices(
  appointments: CalendarAppointment[],
  services: ServiceItem[]
): CalendarAppointment[] {
  const byId = new Map(services.map((s) => [s.id, s]));
  const byTitle = new Map(services.map((s) => [s.title.trim().toLowerCase(), s]));

  return appointments.map((appt) => {
    if (appt.priceUah > 0) return appt;
    const matched =
      (appt.serviceId ? byId.get(appt.serviceId) : undefined) ??
      byTitle.get(appt.serviceName.trim().toLowerCase());
    if (!matched) return appt;
    const fallbackPrice = parsePriceUah(matched.priceLabel);
    return fallbackPrice > 0 ? { ...appt, priceUah: fallbackPrice } : appt;
  });
}

export function parsePriceUah(priceLabel?: string): number {
  if (!priceLabel) return 0;
  const cleaned = priceLabel.replace(/\s+/g, "");
  const match = cleaned.match(/\d+/);
  if (!match) return 0;
  const num = Number(match[0]);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function minutesToTime(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function computeEndTime(startTime: string, durationMin: number): string {
  return minutesToTime(timeToMinutes(startTime) + Math.max(5, durationMin));
}

export type TimeSlotAvailability = {
  time: string;
  available: boolean;
  reason: "booked" | "google" | "past" | null;
};

export function getWorkingHoursForDate(date: string): { openMin: number; closeMin: number } | null {
  const parts = date.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const day = d.getDay(); // 0 = Sun, 6 = Sat
  if (day === 0) return null; // Sunday closed
  if (day === 6) {
    return { openMin: 9 * 60, closeMin: 14 * 60 }; // Saturday 09:00–14:00
  }
  return { openMin: 9 * 60, closeMin: 17 * 60 + 30 }; // Mon–Fri 09:00–17:30
}

export function computeAvailableSlots({
  date,
  durationMin = 30,
  appointments,
  googleBusy = [],
}: {
  date: string;
  durationMin?: number;
  appointments: CalendarAppointment[];
  googleBusy?: BusyInterval[];
}): TimeSlotAvailability[] {
  const hours = getWorkingHoursForDate(date);
  if (!hours) return [];

  const duration = Math.max(15, Math.min(180, durationMin));
  const step = duration <= 15 ? 15 : 30;
  const dayAppointments = appointments.filter(
    (a) => a.date === date && a.status !== "cancelled"
  );

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const isToday = date === todayIso;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const slots: TimeSlotAvailability[] = [];

  for (let start = hours.openMin; start + duration <= hours.closeMin; start += step) {
    const end = start + duration;
    const time = minutesToTime(start);

    if (isToday && start <= nowMinutes + 15) {
      slots.push({ time, available: false, reason: "past" });
      continue;
    }

    const overlapsLocal = dayAppointments.some((appt) => {
      const aStart = timeToMinutes(appt.startTime);
      const aEnd = timeToMinutes(appt.endTime);
      return start < aEnd && end > aStart;
    });

    if (overlapsLocal) {
      slots.push({ time, available: false, reason: "booked" });
      continue;
    }

    const slotStartMs = new Date(`${date}T${time}:00`).getTime();
    const slotEndMs = slotStartMs + duration * 60_000;
    const overlapsGoogle = googleBusy.some(
      (b) => slotStartMs < b.endMs && slotEndMs > b.startMs
    );

    if (overlapsGoogle) {
      slots.push({ time, available: false, reason: "google" });
      continue;
    }

    slots.push({ time, available: true, reason: null });
  }

  return slots;
}

type AppointmentRow = {
  id: string;
  patient_name: string;
  phone: string;
  email: string | null;
  service_id: string | null;
  service_name: string;
  doctor_id: string | null;
  doctor_name: string | null;
  date: string;
  start_time: string;
  end_time: string;
  duration_min: number;
  price_uah: number;
  status: AppointmentStatus;
  manual_status_override: boolean | null;
  notes: string | null;
  lead_id: string | null;
  google_event_id: string | null;
  created_at: Date | string;
  updated_at: Date | string;
};

function mapAppointmentRow(r: AppointmentRow): CalendarAppointment {
  return {
    id: r.id,
    patientName: r.patient_name,
    phone: r.phone,
    email: r.email ?? undefined,
    serviceId: r.service_id ?? undefined,
    serviceName: r.service_name,
    doctorId: r.doctor_id ?? undefined,
    doctorName: r.doctor_name ?? undefined,
    date: r.date,
    startTime: r.start_time,
    endTime: r.end_time,
    durationMin: r.duration_min,
    priceUah: r.price_uah,
    status: r.status,
    manualStatusOverride: Boolean(r.manual_status_override),
    notes: r.notes ?? undefined,
    leadId: r.lead_id ?? undefined,
    googleEventId: r.google_event_id ?? undefined,
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at),
  };
}

function getKyivNowDateTime(): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Kyiv",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${hour}:${get("minute")}`,
  };
}

function isAppointmentExpired(
  appt: CalendarAppointment,
  nowKyiv: { date: string; time: string }
): boolean {
  if (appt.status !== "scheduled" || appt.manualStatusOverride) return false;
  if (appt.date < nowKyiv.date) return true;
  if (appt.date === nowKyiv.date && appt.endTime <= nowKyiv.time) return true;
  return false;
}

export async function listAppointments(filters?: {
  date?: string;
  month?: string;
}): Promise<CalendarAppointment[]> {
  const nowKyiv = getKyivNowDateTime();

  if (isPostgresConfigured()) {
    await ensurePgTables();
    const pool = getPool();
    const clauses: string[] = [];
    const params: string[] = [];

    if (filters?.date) {
      params.push(filters.date);
      clauses.push(`date = $${params.length}`);
    } else if (filters?.month) {
      params.push(`${filters.month}%`);
      clauses.push(`date LIKE $${params.length}`);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    const { rows } = await pool.query<AppointmentRow>(
      `SELECT * FROM calendar_appointments ${where} ORDER BY date ASC, start_time ASC`,
      params
    );
    const mapped = rows.map(mapAppointmentRow);
    const expiredIds = mapped.filter((a) => isAppointmentExpired(a, nowKyiv)).map((a) => a.id);
    if (expiredIds.length > 0) {
      const nowIso = new Date().toISOString();
      await pool.query(
        `UPDATE calendar_appointments SET status = 'completed', updated_at = $2 WHERE id = ANY($1::text[])`,
        [expiredIds, nowIso]
      );
      const expiredSet = new Set(expiredIds);
      return mapped.map((a) =>
        expiredSet.has(a.id) ? { ...a, status: "completed", updatedAt: nowIso } : a
      );
    }
    return mapped;
  }

  const store = await readJsonStore();
  const allItems = [...(store?.appointments ?? [])];
  const expiredIds = allItems.filter((a) => isAppointmentExpired(a, nowKyiv)).map((a) => a.id);
  let items = allItems;
  if (expiredIds.length > 0) {
    const expiredSet = new Set(expiredIds);
    const nowIso = new Date().toISOString();
    items = allItems.map((a) =>
      expiredSet.has(a.id) ? { ...a, status: "completed" as const, updatedAt: nowIso } : a
    );
    await withStoreLock(async () => {
      const latest = await readJsonStore();
      if (latest) {
        latest.appointments = (latest.appointments ?? []).map((a) =>
          expiredSet.has(a.id) ? { ...a, status: "completed" as const, updatedAt: nowIso } : a
        );
        await writeJsonStore(latest);
      }
    });
  }
  if (filters?.date) {
    items = items.filter((a) => a.date === filters.date);
  } else if (filters?.month) {
    items = items.filter((a) => a.date.startsWith(filters.month!));
  }
  return items.sort((a, b) =>
    `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)
  );
}

export async function createAppointment(input: {
  patientName: string;
  phone: string;
  email?: string;
  serviceId?: string;
  serviceName: string;
  doctorId?: string;
  doctorName?: string;
  date: string;
  startTime: string;
  durationMin: number;
  priceUah: number;
  status?: AppointmentStatus;
  notes?: string;
  leadId?: string;
}): Promise<CalendarAppointment> {
  const now = new Date().toISOString();
  const durationMin = Math.max(15, Math.min(240, Math.round(input.durationMin || 30)));
  const appt: CalendarAppointment = {
    id: `appt-${randomUUID().slice(0, 10)}`,
    patientName: input.patientName.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || undefined,
    serviceId: input.serviceId || undefined,
    serviceName: input.serviceName.trim(),
    doctorId: input.doctorId || undefined,
    doctorName: input.doctorName || undefined,
    date: input.date,
    startTime: input.startTime,
    endTime: computeEndTime(input.startTime, durationMin),
    durationMin,
    priceUah: Math.max(0, Math.round(input.priceUah || 0)),
    status: input.status ?? "scheduled",
    notes: input.notes?.trim() || undefined,
    leadId: input.leadId || undefined,
    createdAt: now,
    updatedAt: now,
  };

  // Optional Google Calendar sync
  if (appt.status !== "cancelled") {
    const googleEventId = await createGoogleCalendarEvent(appt);
    if (googleEventId) appt.googleEventId = googleEventId;
  }

  if (isPostgresConfigured()) {
    await ensurePgTables();
    const pool = getPool();
    await pool.query(
      `INSERT INTO calendar_appointments
       (id, patient_name, phone, email, service_id, service_name, doctor_id, doctor_name, date, start_time, end_time, duration_min, price_uah, status, notes, lead_id, google_event_id, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
      [
        appt.id,
        appt.patientName,
        appt.phone,
        appt.email ?? null,
        appt.serviceId ?? null,
        appt.serviceName,
        appt.doctorId ?? null,
        appt.doctorName ?? null,
        appt.date,
        appt.startTime,
        appt.endTime,
        appt.durationMin,
        appt.priceUah,
        appt.status,
        appt.notes ?? null,
        appt.leadId ?? null,
        appt.googleEventId ?? null,
        appt.createdAt,
        appt.updatedAt,
      ]
    );
    return appt;
  }

  return withStoreLock(async () => {
    const store = await readJsonStore();
    if (store) {
      store.appointments = [...(store.appointments ?? []), appt];
      await writeJsonStore(store);
    }
    return appt;
  });
}

export async function updateAppointment(
  id: string,
  patch: Partial<{
    patientName: string;
    phone: string;
    serviceId: string;
    serviceName: string;
    doctorId: string;
    doctorName: string;
    status: AppointmentStatus;
    date: string;
    startTime: string;
    durationMin: number;
    priceUah: number;
    notes: string;
  }>
): Promise<CalendarAppointment | null> {
  const all = await listAppointments();
  const existing = all.find((a) => a.id === id);
  if (!existing) return null;

  const nextDuration = patch.durationMin ?? existing.durationMin;
  const nextStart = patch.startTime ?? existing.startTime;
  const isRescheduled =
    (patch.date !== undefined && patch.date !== existing.date) ||
    (patch.startTime !== undefined && patch.startTime !== existing.startTime);

  const updated: CalendarAppointment = {
    ...existing,
    patientName: patch.patientName !== undefined ? patch.patientName.trim() : existing.patientName,
    phone: patch.phone !== undefined ? patch.phone.trim() : existing.phone,
    serviceId: patch.serviceId !== undefined ? patch.serviceId || undefined : existing.serviceId,
    serviceName: patch.serviceName !== undefined ? patch.serviceName.trim() : existing.serviceName,
    doctorId: patch.doctorId !== undefined ? patch.doctorId || undefined : existing.doctorId,
    doctorName: patch.doctorName !== undefined ? patch.doctorName || undefined : existing.doctorName,
    status: patch.status ?? existing.status,
    manualStatusOverride:
      patch.status !== undefined
        ? true
        : isRescheduled
          ? false
          : existing.manualStatusOverride,
    date: patch.date ?? existing.date,
    startTime: nextStart,
    durationMin: nextDuration,
    endTime: computeEndTime(nextStart, nextDuration),
    priceUah: patch.priceUah !== undefined ? Math.max(0, Math.round(patch.priceUah)) : existing.priceUah,
    notes: patch.notes !== undefined ? patch.notes.trim() || undefined : existing.notes,
    updatedAt: new Date().toISOString(),
  };

  if (updated.googleEventId) {
    if (updated.status === "cancelled") {
      await deleteGoogleCalendarEvent(updated.googleEventId);
      updated.googleEventId = undefined;
    } else {
      await updateGoogleCalendarEvent(updated.googleEventId, updated);
    }
  } else if (updated.status !== "cancelled") {
    const newEventId = await createGoogleCalendarEvent(updated);
    if (newEventId) updated.googleEventId = newEventId;
  }

  if (isPostgresConfigured()) {
    await ensurePgTables();
    const pool = getPool();
    await pool.query(
      `UPDATE calendar_appointments
       SET patient_name = $2, phone = $3, service_id = $4, service_name = $5, doctor_id = $6, doctor_name = $7, date = $8, start_time = $9, end_time = $10, duration_min = $11, price_uah = $12, status = $13, manual_status_override = $14, notes = $15, google_event_id = $16, updated_at = $17
       WHERE id = $1`,
      [
        id,
        updated.patientName,
        updated.phone,
        updated.serviceId ?? null,
        updated.serviceName,
        updated.doctorId ?? null,
        updated.doctorName ?? null,
        updated.date,
        updated.startTime,
        updated.endTime,
        updated.durationMin,
        updated.priceUah,
        updated.status,
        Boolean(updated.manualStatusOverride),
        updated.notes ?? null,
        updated.googleEventId ?? null,
        updated.updatedAt,
      ]
    );
    return updated;
  }

  return withStoreLock(async () => {
    const store = await readJsonStore();
    if (store) {
      store.appointments = (store.appointments ?? []).map((a) => (a.id === id ? updated : a));
      await writeJsonStore(store);
    }
    return updated;
  });
}

export async function deleteAppointment(id: string): Promise<boolean> {
  const all = await listAppointments();
  const existing = all.find((a) => a.id === id);
  if (!existing) return false;

  if (existing.googleEventId) {
    await deleteGoogleCalendarEvent(existing.googleEventId);
  }

  if (isPostgresConfigured()) {
    await ensurePgTables();
    const pool = getPool();
    const res = await pool.query("DELETE FROM calendar_appointments WHERE id = $1", [id]);
    return (res.rowCount ?? 0) > 0;
  }

  return withStoreLock(async () => {
    const store = await readJsonStore();
    if (!store) return false;
    const before = store.appointments?.length ?? 0;
    store.appointments = (store.appointments ?? []).filter((a) => a.id !== id);
    await writeJsonStore(store);
    return (store.appointments?.length ?? 0) < before;
  });
}

export async function listExpenses(month?: string): Promise<MonthlyExpense[]> {
  if (isPostgresConfigured()) {
    await ensurePgTables();
    const pool = getPool();
    const { rows } = await pool.query<{
      id: string;
      month: string;
      title: string;
      category: ExpenseCategory;
      amount_uah: number;
      date: string;
      created_at: Date | string;
    }>(
      month
        ? "SELECT * FROM monthly_expenses WHERE month = $1 ORDER BY date DESC, created_at DESC"
        : "SELECT * FROM monthly_expenses ORDER BY date DESC, created_at DESC",
      month ? [month] : []
    );
    return rows.map((r) => ({
      id: r.id,
      month: r.month,
      title: r.title,
      category: r.category,
      amountUah: r.amount_uah,
      date: r.date,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    }));
  }

  const store = await readJsonStore();
  let items = [...(store?.expenses ?? [])];
  if (month) items = items.filter((e) => e.month === month);
  return items.sort((a, b) => b.date.localeCompare(a.date));
}

export async function createExpense(input: {
  title: string;
  category: ExpenseCategory;
  amountUah: number;
  date: string;
}): Promise<MonthlyExpense> {
  const expense: MonthlyExpense = {
    id: `exp-${randomUUID().slice(0, 10)}`,
    month: input.date.slice(0, 7),
    title: input.title.trim(),
    category: input.category,
    amountUah: Math.max(0, Math.round(input.amountUah)),
    date: input.date,
    createdAt: new Date().toISOString(),
  };

  if (isPostgresConfigured()) {
    await ensurePgTables();
    const pool = getPool();
    await pool.query(
      `INSERT INTO monthly_expenses (id, month, title, category, amount_uah, date, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [
        expense.id,
        expense.month,
        expense.title,
        expense.category,
        expense.amountUah,
        expense.date,
        expense.createdAt,
      ]
    );
    return expense;
  }

  return withStoreLock(async () => {
    const store = await readJsonStore();
    if (store) {
      store.expenses = [...(store.expenses ?? []), expense];
      await writeJsonStore(store);
    }
    return expense;
  });
}

export async function deleteExpense(id: string): Promise<boolean> {
  if (isPostgresConfigured()) {
    await ensurePgTables();
    const pool = getPool();
    const res = await pool.query("DELETE FROM monthly_expenses WHERE id = $1", [id]);
    return (res.rowCount ?? 0) > 0;
  }

  return withStoreLock(async () => {
    const store = await readJsonStore();
    if (!store) return false;
    const before = store.expenses?.length ?? 0;
    store.expenses = (store.expenses ?? []).filter((e) => e.id !== id);
    await writeJsonStore(store);
    return (store.expenses?.length ?? 0) < before;
  });
}

export function computeFinanceSummary(
  appointments: CalendarAppointment[],
  expenses: MonthlyExpense[]
) {
  let completedRevenue = 0;
  let scheduledRevenue = 0;
  let completedCount = 0;
  let scheduledCount = 0;

  for (const a of appointments) {
    if (a.status === "completed") {
      completedRevenue += a.priceUah;
      completedCount += 1;
    } else if (a.status === "scheduled") {
      scheduledRevenue += a.priceUah;
      scheduledCount += 1;
    }
  }

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amountUah, 0);
  return {
    completedRevenue,
    scheduledRevenue,
    completedCount,
    scheduledCount,
    totalExpenses,
    netProfit: completedRevenue - totalExpenses,
  };
}
