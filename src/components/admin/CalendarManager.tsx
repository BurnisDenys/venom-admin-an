"use client";

import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { PillButton } from "@/components/ui/PillButton";
import { filterDoctorsForService } from "@/lib/directions";
import type {
  AppointmentStatus,
  CalendarAppointment,
  Doctor,
  ServiceItem,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type GoogleStatus = {
  connected: boolean;
  calendarId: string | null;
  timezone: string;
};

type SlotOption = {
  time: string;
  available: boolean;
  reason: "booked" | "google" | "past" | null;
};

const WEEKDAYS_UK = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  const text = new Intl.DateTimeFormat("uk-UA", {
    month: "long",
    year: "numeric",
  }).format(d);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function parseServicePrice(priceLabel?: string): number {
  if (!priceLabel) return 0;
  const match = priceLabel.replace(/\s+/g, "").match(/\d+/);
  return match ? Number(match[0]) : 0;
}

function buildMonthGrid(ym: string): Array<string | null> {
  const [y, m] = ym.split("-").map(Number);
  const firstDay = new Date(y, m - 1, 1);
  const lastDay = new Date(y, m, 0).getDate();
  const startOffset = (firstDay.getDay() + 6) % 7;
  const cells: Array<string | null> = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let day = 1; day <= lastDay; day++) {
    cells.push(`${ym}-${String(day).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function CalendarManager({
  initialMonth,
  initialAppointments,
  initialGoogleStatus,
  services,
  doctors,
}: {
  initialMonth: string;
  initialAppointments: CalendarAppointment[];
  initialGoogleStatus: GoogleStatus;
  services: ServiceItem[];
  doctors: Doctor[];
}) {
  const todayIso = useMemo(() => getTodayIso(), []);
  const [month, setMonth] = useState(initialMonth);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [appointments, setAppointments] = useState<CalendarAppointment[]>(initialAppointments);
  const [googleStatus, setGoogleStatus] = useState<GoogleStatus>(initialGoogleStatus);
  const [loadingMonth, setLoadingMonth] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);

  // Create / Edit appointment modal
  const [createOpen, setCreateOpen] = useState(false);
  const [editingApptId, setEditingApptId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("+380");
  const [formServiceId, setFormServiceId] = useState(services[0]?.id ?? "");
  const [formDoctorId, setFormDoctorId] = useState("");
  const [formDate, setFormDate] = useState(todayIso);
  const [formTime, setFormTime] = useState("");
  const [formPrice, setFormPrice] = useState<string>(() => {
    const initialPrice = parseServicePrice(services[0]?.priceLabel);
    return initialPrice > 0 ? String(initialPrice) : "";
  });
  const [formNotes, setFormNotes] = useState("");
  const [availableSlots, setAvailableSlots] = useState<SlotOption[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [savingAppt, setSavingAppt] = useState(false);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState("");

  const selectedService = useMemo(
    () => services.find((s) => s.id === formServiceId) ?? null,
    [services, formServiceId]
  );
  const filteredDoctors = useMemo(
    () => filterDoctorsForService(doctors, selectedService?.title, selectedService?.category),
    [doctors, selectedService]
  );
  const autoDuration = selectedService?.durationMin ?? 30;
  const autoPrice = parseServicePrice(selectedService?.priceLabel);

  useEffect(() => {
    if (formDoctorId && !filteredDoctors.some((d) => d.id === formDoctorId)) {
      setFormDoctorId("");
    }
  }, [formDoctorId, filteredDoctors]);

  const editingAppt = useMemo(
    () => (editingApptId ? appointments.find((a) => a.id === editingApptId) ?? null : null),
    [appointments, editingApptId]
  );

  useEffect(() => {
    if (!editingApptId) {
      setFormPrice(autoPrice > 0 ? String(autoPrice) : "");
    }
  }, [formServiceId, autoPrice, editingApptId]);

  const monthGrid = useMemo(() => buildMonthGrid(month), [month]);

  const appointmentsByDate = useMemo(() => {
    const map = new Map<string, CalendarAppointment[]>();
    for (const a of appointments) {
      const list = map.get(a.date) ?? [];
      list.push(a);
      map.set(a.date, list);
    }
    return map;
  }, [appointments]);

  const selectedDayAppointments = useMemo(
    () =>
      (appointmentsByDate.get(selectedDate) ?? []).sort((a, b) =>
        a.startTime.localeCompare(b.startTime)
      ),
    [appointmentsByDate, selectedDate]
  );

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Periodically auto-complete appointments whose endTime has passed in real time
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const nowIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const nowHm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const hasNewlyExpired = appointments.some(
        (a) =>
          a.status === "scheduled" &&
          !a.manualStatusOverride &&
          (a.date < nowIso || (a.date === nowIso && a.endTime <= nowHm))
      );
      if (hasNewlyExpired) {
        void loadMonthData(month);
      }
    }, 30_000);
    return () => clearInterval(timer);
  }, [appointments, month]);

  const loadMonthData = async (targetMonth: string) => {
    setLoadingMonth(true);
    try {
      const res = await fetch(`/api/admin/calendar?month=${encodeURIComponent(targetMonth)}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        appointments: CalendarAppointment[];
        google: GoogleStatus;
      };
      setAppointments(data.appointments);
      setGoogleStatus(data.google);
    } finally {
      setLoadingMonth(false);
    }
  };

  const handleMonthChange = (delta: number) => {
    const next = shiftMonth(month, delta);
    setMonth(next);
    setSelectedDate(`${next}-01`);
    loadMonthData(next);
  };

  useEffect(() => {
    if (!createOpen || !formDate) return;
    setLoadingSlots(true);
    fetch(
      `/api/calendar/slots?date=${encodeURIComponent(formDate)}&duration=${encodeURIComponent(String(autoDuration))}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { slots?: SlotOption[] } | null) => {
        const rawList = data?.slots ?? [];
        const list =
          editingAppt && editingAppt.date === formDate
            ? rawList.map((s) =>
                s.time === editingAppt.startTime ? { ...s, available: true, reason: null } : s
              )
            : rawList;
        setAvailableSlots(list);
        const firstFree = list.find((s) => s.available);
        setFormTime((prev) =>
          list.some((s) => s.time === prev && s.available) ? prev : firstFree?.time ?? ""
        );
      })
      .finally(() => setLoadingSlots(false));
  }, [createOpen, formDate, autoDuration, editingAppt]);

  const openCreateModal = () => {
    setEditingApptId(null);
    setFormName("");
    setFormPhone("+380");
    setFormServiceId(services[0]?.id ?? "");
    setFormDoctorId("");
    setFormDate(selectedDate || todayIso);
    setFormTime("");
    const initialPrice = parseServicePrice(services[0]?.priceLabel);
    setFormPrice(initialPrice > 0 ? String(initialPrice) : "");
    setFormNotes("");
    setCreateOpen(true);
  };

  const openEditModal = (appt: CalendarAppointment) => {
    setEditingApptId(appt.id);
    setFormName(appt.patientName);
    setFormPhone(appt.phone);
    setFormServiceId(
      appt.serviceId && services.some((s) => s.id === appt.serviceId)
        ? appt.serviceId
        : services.find((s) => s.title === appt.serviceName)?.id ?? services[0]?.id ?? ""
    );
    setFormDoctorId(appt.doctorId ?? "");
    setFormDate(appt.date);
    setFormTime(appt.startTime);
    setFormPrice(appt.priceUah > 0 ? String(appt.priceUah) : "");
    setFormNotes(appt.notes ?? "");
    setCreateOpen(true);
  };

  const handleSaveAppointment = async (e: FormEvent) => {
    e.preventDefault();
    if (!formTime) {
      setToast("Оберіть доступний час.");
      return;
    }
    setSavingAppt(true);
    try {
      const isEdit = Boolean(editingApptId);
      const url = isEdit ? `/api/admin/calendar/${editingApptId}` : "/api/admin/calendar";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: formName.trim(),
          phone: formPhone.trim(),
          serviceId: formServiceId || "",
          doctorId: formDoctorId || "",
          date: formDate,
          startTime: formTime,
          durationMin: autoDuration,
          priceUah: Math.max(0, Number(formPrice) || 0),
          notes: formNotes.trim(),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        appointment?: CalendarAppointment;
        googleError?: string | null;
        error?: string;
      } | null;
      if (!res.ok || !data?.appointment) {
        setToast(data?.error || (isEdit ? "Не вдалося оновити запис." : "Не вдалося створити запис."));
        return;
      }
      if (isEdit) {
        const nextAppt = data.appointment;
        setAppointments((prev) =>
          nextAppt.date.startsWith(month)
            ? prev.map((a) => (a.id === nextAppt.id ? nextAppt : a))
            : prev.filter((a) => a.id !== nextAppt.id)
        );
        setSelectedDate(nextAppt.date);
        setCreateOpen(false);
        setEditingApptId(null);
        setToast("Запис оновлено.");
      } else {
        if (data.appointment.date.startsWith(month)) {
          setAppointments((prev) => [...prev, data.appointment!]);
        }
        setSelectedDate(data.appointment.date);
        setCreateOpen(false);
        setFormName("");
        setFormPhone("+380");
        setFormNotes("");
        setToast(
          data.appointment.googleEventId
            ? "Записано та додано в Google Calendar."
            : data.googleError
              ? `Записано локально, але Google Calendar повернув помилку: ${data.googleError}`
              : "Запис додано в календар."
        );
      }
    } finally {
      setSavingAppt(false);
    }
  };

  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    const res = await fetch(`/api/admin/calendar/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { appointment: CalendarAppointment };
    setAppointments((prev) => prev.map((a) => (a.id === id ? data.appointment : a)));
    setToast(status === "completed" ? "Візит завершено." : "Статус оновлено.");
  };

  const handleSaveInlinePrice = async (id: string) => {
    const parsed = Math.max(0, Math.round(Number(priceDraft) || 0));
    const res = await fetch(`/api/admin/calendar/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priceUah: parsed }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { appointment: CalendarAppointment };
    setAppointments((prev) => prev.map((a) => (a.id === id ? data.appointment : a)));
    setEditingPriceId(null);
    setToast("Вартість збережено.");
  };

  const handleDeleteAppointment = async (id: string) => {
    const res = await fetch(`/api/admin/calendar/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    setAppointments((prev) => prev.filter((a) => a.id !== id));
    setToast("Запис видалено.");
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[#0b0c0f]">Календар</h1>
            <button
              type="button"
              onClick={() => setGoogleModalOpen(true)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
                googleStatus.connected
                  ? "bg-[#e8f8f0] text-[#067647] hover:bg-[#d3f2e3]"
                  : "bg-[#f5f6f8] text-[#6b7280] hover:bg-[#ebedf0] hover:text-[#0b0c0f]"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  googleStatus.connected ? "bg-[#12b76a]" : "bg-[#9aa0a8]"
                )}
              />
              {googleStatus.connected ? "Google Calendar підключено" : "Локальний календар"}
              <Info className="h-3 w-3" />
            </button>
          </div>
          <p className="text-xs text-[#6b7280]">
            Розклад прийомів — вручну або підтвердженням із розділу «Вхідні». Фінанси — у розділі
            «Аналітика».
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {toast ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f8f0] px-2.5 py-1 text-xs font-medium text-[#067647]">
              <Check className="h-3.5 w-3.5" />
              {toast}
            </span>
          ) : null}

          <div className="inline-flex items-center gap-1 rounded-full border border-[#e4e7ec] bg-white p-1">
            <button
              type="button"
              onClick={() => handleMonthChange(-1)}
              aria-label="Попередній місяць"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#475467] hover:bg-[#f5f6f8]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[130px] text-center text-xs font-semibold text-[#0b0c0f]">
              {formatMonthLabel(month)}
            </span>
            <button
              type="button"
              onClick={() => handleMonthChange(1)}
              aria-label="Наступний місяць"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#475467] hover:bg-[#f5f6f8]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0b63f6] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0646d4]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Новий запис</span>
          </button>
        </div>
      </div>

      {/* Calendar Grid + Selected Day Schedule */}
      <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
        <section className="rounded-2xl border border-[#e4e7ec] bg-white p-4 lg:col-span-7">
          <div className="grid grid-cols-7 gap-1 pb-2 text-center text-[11px] font-semibold text-[#6b7280]">
            {WEEKDAYS_UK.map((wd) => (
              <div key={wd}>{wd}</div>
            ))}
          </div>

          <div
            className={cn(
              "grid grid-cols-7 gap-1.5 transition-opacity duration-200",
              loadingMonth && "opacity-60"
            )}
          >
            {monthGrid.map((dateIso, idx) => {
              if (!dateIso) {
                return <div key={`empty-${idx}`} className="h-16 rounded-xl sm:h-20" />;
              }
              const dayNum = Number(dateIso.slice(-2));
              const dayAppts = (appointmentsByDate.get(dateIso) ?? []).filter(
                (a) => a.status !== "cancelled"
              );
              const isSelected = dateIso === selectedDate;
              const isToday = dateIso === todayIso;

              return (
                <button
                  key={dateIso}
                  type="button"
                  onClick={() => setSelectedDate(dateIso)}
                  className={cn(
                    "flex h-16 cursor-pointer flex-col items-start justify-between rounded-xl border p-2 text-left transition-all duration-150 sm:h-20",
                    isSelected
                      ? "border-[#0b63f6] bg-[#f2f7ff] ring-1 ring-[#0b63f6]/30"
                      : "border-[#f0f2f5] bg-white hover:border-[#d0d5dd] hover:bg-[#fafbfc]"
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                      isToday
                        ? "bg-[#0b63f6] text-white"
                        : isSelected
                          ? "text-[#0b63f6]"
                          : "text-[#0b0c0f]"
                    )}
                  >
                    {dayNum}
                  </span>

                  {dayAppts.length > 0 ? (
                    <span className="inline-flex items-center rounded-full bg-[#e8f0fe] px-1.5 py-px text-[10px] font-semibold text-[#0b63f6]">
                      {dayAppts.length} зап.
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Day Schedule */}
        <section className="rounded-2xl border border-[#e4e7ec] bg-white lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#eef0f3] px-4 py-3.5">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[#0b63f6]" />
              <h2 className="text-sm font-semibold text-[#0b0c0f]">
                {selectedDate === todayIso ? "Сьогодні" : selectedDate}
              </h2>
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              className="cursor-pointer text-xs font-semibold text-[#0b63f6] hover:text-[#0646d4]"
            >
              + Додати
            </button>
          </div>

          <div className="max-h-[460px] divide-y divide-[#f2f4f7] overflow-y-auto">
            {selectedDayAppointments.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-xs font-medium text-[#475467]">На цей день записів немає</p>
                <p className="mt-1 text-[11px] text-[#9aa0a8]">
                  Додайте запис вручну або підтвердіть заявку у «Вхідних»
                </p>
              </div>
            ) : (
              selectedDayAppointments.map((appt) => (
                <div key={appt.id} className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f5f6f8] px-2 py-0.5 text-[11px] font-semibold text-[#0b0c0f] tabular-nums">
                          <Clock className="h-3 w-3 text-[#6b7280]" />
                          {appt.startTime}–{appt.endTime}
                        </span>
                        <span className="truncate text-sm font-semibold text-[#0b0c0f]">
                          {appt.patientName}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#475467]">
                        {appt.serviceName} ({appt.durationMin} хв)
                        {appt.doctorName ? ` · ${appt.doctorName}` : ""}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#6b7280]">{appt.phone}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {editingPriceId === appt.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleSaveInlinePrice(appt.id);
                          }}
                          className="flex items-center gap-1"
                        >
                          <input
                            type="number"
                            min="0"
                            autoFocus
                            value={priceDraft}
                            onChange={(e) => setPriceDraft(e.target.value)}
                            placeholder="грн"
                            className="h-7 w-20 rounded-lg border border-[#0b63f6] px-2 text-xs font-semibold outline-none tabular-nums"
                          />
                          <button
                            type="submit"
                            className="h-7 cursor-pointer rounded-lg bg-[#0b63f6] px-2 text-[11px] font-semibold text-white"
                          >
                            OK
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPriceId(appt.id);
                            setPriceDraft(appt.priceUah > 0 ? String(appt.priceUah) : "");
                          }}
                          title="Змінити вартість"
                          className={cn(
                            "cursor-pointer rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums transition-colors",
                            appt.priceUah > 0
                              ? "bg-[#f5f6f8] text-[#0b0c0f] hover:bg-[#e8f0fe] hover:text-[#0b63f6]"
                              : "bg-[#fff4e5] text-[#b54708] hover:bg-[#ffe8cc]"
                          )}
                        >
                          {appt.priceUah > 0 ? `${appt.priceUah} грн` : "Вказати ціну"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(appt)}
                        title="Редагувати або перенести запис"
                        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#6b7280] hover:bg-[#e8f0fe] hover:text-[#0b63f6]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAppointment(appt.id)}
                        title="Видалити запис"
                        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#9aa0a8] hover:bg-[#fef2f2] hover:text-[#f24a58]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {appt.notes ? (
                    <p className="rounded-lg bg-[#fafbfc] px-2.5 py-1.5 text-[11px] text-[#475467]">
                      {appt.notes}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      {appt.status === "cancelled" ? (
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-9 items-center rounded-xl bg-[#f2f4f7] px-3 text-xs font-semibold text-[#6b7280]">
                            Скасовано
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(appt.id, "scheduled")}
                            className="h-9 cursor-pointer rounded-xl border border-[#e4e7ec] bg-white px-3 text-xs font-semibold text-[#0b63f6] transition-colors hover:border-[#0b63f6] hover:bg-[#f2f7ff]"
                          >
                            Відновити
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleStatusChange(
                                appt.id,
                                appt.status === "completed" ? "scheduled" : "completed"
                              )
                            }
                            title={
                              appt.status === "completed"
                                ? "Натисніть, щоб повернути в «Записано»"
                                : "Позначити прийом як завершений"
                            }
                            className={cn(
                              "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-all duration-150",
                              appt.status === "completed"
                                ? "border-[#a6f4c5] bg-[#e8f8f0] text-[#067647] hover:bg-[#d1fadf]"
                                : "border-[#d0d5dd] bg-white text-[#0b0c0f] hover:border-[#12b76a] hover:bg-[#ecfdf3] hover:text-[#067647]"
                            )}
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            {appt.status === "completed" ? "Завершено" : "Позначити завершеним"}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleStatusChange(appt.id, "cancelled")}
                            className="h-9 cursor-pointer rounded-xl px-2.5 text-xs font-medium text-[#6b7280] transition-colors hover:bg-[#fef2f2] hover:text-[#f24a58]"
                          >
                            Скасувати
                          </button>
                        </>
                      )}
                    </div>

                    {appt.googleEventId ? (
                      <span className="text-[11px] font-medium text-[#067647]">
                        ✓ Google Calendar
                      </span>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Create Appointment Modal */}
      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#05163f]/45 p-4 backdrop-blur-[2px] sm:items-center">
          <div className="my-auto max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl animate-[popIn_200ms_cubic-bezier(0.22,1,0.36,1)]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#0b0c0f]">
                {editingApptId ? "Редагувати запис" : "Новий запис у календар"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCreateOpen(false);
                  setEditingApptId(null);
                }}
                className="cursor-pointer rounded-lg p-1 text-[#6b7280] hover:bg-[#f5f6f8]"
                aria-label="Закрити"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAppointment} className="mt-4 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">
                    Пацієнт
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Ірина Петренко"
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-[#0b63f6]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">
                    Телефон
                  </label>
                  <input
                    type="tel"
                    required
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="+380671234567"
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-[#0b63f6]"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">Послуга</label>
                  <select
                    value={formServiceId}
                    onChange={(e) => setFormServiceId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-[#0b63f6]"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">
                    Вартість (грн)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    placeholder="650"
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-[#0b63f6]"
                  />
                </div>
              </div>
              {selectedService ? (
                <p className="-mt-2 text-[11px] text-[#6b7280]">
                  Тривалість: <strong className="text-[#0b0c0f]">{autoDuration} хв</strong>
                  {autoPrice === 0 ? " · У послузі не вказано фіксовану ціну — введіть вручну" : ""}
                </p>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">Дата</label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-[#0b63f6]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">
                    Лікар (необов&apos;язково)
                  </label>
                  <select
                    value={formDoctorId}
                    onChange={(e) => setFormDoctorId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-[#0b63f6]"
                  >
                    <option value="">Не обрано</option>
                    {filteredDoctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.fullName} ({d.specialtyBadge})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0b0c0f]">
                  Доступні години ({autoDuration} хв)
                </label>
                {loadingSlots ? (
                  <p className="text-xs text-[#6b7280]">Перевіряємо вільний час...</p>
                ) : availableSlots.length === 0 ? (
                  <p className="rounded-xl bg-[#fafbfc] px-3 py-2.5 text-xs text-[#6b7280]">
                    На обрану дату клініка не працює (неділя — вихідний).
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {availableSlots.map((slot) => {
                      const active = formTime === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setFormTime(slot.time)}
                          className={cn(
                            "rounded-full border px-3 py-1.5 text-xs font-medium tabular-nums transition-colors",
                            !slot.available
                              ? "cursor-not-allowed border-[#f0f2f5] bg-[#fafbfc] text-[#c4cad4] line-through"
                              : active
                                ? "cursor-pointer border-[#0b63f6] bg-[#0b63f6] text-white"
                                : "cursor-pointer border-[#e4e7ec] bg-white text-[#0b0c0f] hover:border-[#0b63f6]/50"
                          )}
                        >
                          {slot.time}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">Коментар</label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full rounded-xl border border-[#e4e7ec] p-3 text-sm outline-none focus:border-[#0b63f6]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <PillButton
                  variant="outline"
                  size="md"
                  dot={false}
                  onClick={() => {
                    setCreateOpen(false);
                    setEditingApptId(null);
                  }}
                >
                  Скасувати
                </PillButton>
                <PillButton
                  type="submit"
                  variant="primary"
                  size="md"
                  dot={false}
                  disabled={savingAppt || !formTime}
                >
                  {savingAppt ? "Збереження..." : editingApptId ? "Зберегти зміни" : "Записати"}
                </PillButton>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Google Calendar Setup Info Modal */}
      {googleModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05163f]/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-2xl animate-[popIn_200ms_cubic-bezier(0.22,1,0.36,1)]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#0b0c0f]">
                Підключення Google Calendar
              </h2>
              <button
                type="button"
                onClick={() => setGoogleModalOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-[#6b7280] hover:bg-[#f5f6f8]"
                aria-label="Закрити"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#475467]">
              <p>
                {googleStatus.connected ? (
                  <span className="font-semibold text-[#067647]">
                    Підключено (ID: {googleStatus.calendarId}, {googleStatus.timezone}). Усі нові
                    записи синхронізуються автоматично.
                  </span>
                ) : (
                  <span>
                    Зараз календар працює локально. Щоб увімкнути двосторонню синхронізацію з
                    Google Calendar:
                  </span>
                )}
              </p>

              <ol className="list-decimal space-y-1.5 pl-4 text-[#3b3f46]">
                <li>У Google Cloud Console увімкніть Google Calendar API і створіть Service Account.</li>
                <li>Згенеруйте JSON-ключ для сервісного акаунта.</li>
                <li>Надайте доступ email сервісного акаунта у вашому Google Calendar (зміна подій).</li>
                <li>Додайте змінні у <code>.env.local</code> та перезапустіть сервер:</li>
              </ol>

              <pre className="overflow-x-auto rounded-xl bg-[#f5f6f8] p-3 text-[11px] text-[#0b0c0f]">
{`GOOGLE_CALENDAR_ID=your-calendar-id@group.calendar.google.com
GOOGLE_CALENDAR_TIMEZONE=Europe/Kyiv
GOOGLE_SERVICE_ACCOUNT_EMAIL=xxx@xxx.iam.gserviceaccount.com
GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n"`}
              </pre>
            </div>

            <div className="mt-5 flex justify-end">
              <PillButton
                variant="primary"
                size="md"
                dot={false}
                onClick={() => setGoogleModalOpen(false)}
              >
                Зрозуміло
              </PillButton>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
