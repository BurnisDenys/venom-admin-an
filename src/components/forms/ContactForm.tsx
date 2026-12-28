"use client";

import { CheckCircle2 } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Confetti } from "@/components/ui/Confetti";
import { DatePicker } from "@/components/ui/DatePicker";
import { PillButton } from "@/components/ui/PillButton";
import { ServiceSelect } from "@/components/ui/ServiceSelect";
import { TimeSlotPicker, type AvailableSlot } from "@/components/ui/TimeSlotPicker";
import { validatePhoneInput } from "@/lib/form-validation";
import { filterDoctorsForService } from "@/lib/directions";
import type { Doctor, ServiceItem } from "@/lib/types";

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDayOfWeek(isoDate: string): number | null {
  if (!isoDate) return null;
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]).getDay();
}

export function ContactForm({
  services = [],
  doctors = [],
}: {
  services?: ServiceItem[];
  doctors?: Doctor[];
}) {
  const minDate = useMemo(() => getTodayIsoDate(), []);

  const serviceOptions = useMemo(
    () => [
      { value: "unsure", label: "Не знаю, порадьте" },
      ...services.map((service) => ({
        value: service.id,
        label: service.title,
      })),
    ],
    [services]
  );

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("+380");
  const [serviceId, setServiceId] = useState(services[0]?.id || "unsure");
  const [doctorId, setDoctorId] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [selectedHour, setSelectedHour] = useState("");
  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [touched, setTouched] = useState<{ phone?: boolean }>({});
  const [dateError, setDateError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const selectedServiceItem = useMemo(
    () => services.find((s) => s.id === serviceId),
    [services, serviceId]
  );

  const filteredDoctors = useMemo(
    () =>
      filterDoctorsForService(
        doctors,
        serviceId === "unsure" ? "" : selectedServiceItem?.title,
        selectedServiceItem?.category
      ),
    [doctors, serviceId, selectedServiceItem]
  );

  const doctorOptions = useMemo(
    () => [
      { value: "", label: "Перший доступний спеціаліст" },
      ...filteredDoctors.map((doctor) => ({
        value: doctor.id,
        label: doctor.fullName,
        meta: doctor.specialtyBadge,
      })),
    ],
    [filteredDoctors]
  );

  useEffect(() => {
    if (doctorId && !filteredDoctors.some((d) => d.id === doctorId)) {
      setDoctorId("");
    }
  }, [doctorId, filteredDoctors]);

  const selectedDay = getDayOfWeek(preferredDate);
  const isSaturday = selectedDay === 6;
  const isSunday = selectedDay === 0;

  const selectedServiceDuration = useMemo(() => {
    const svc = services.find((s) => s.id === serviceId);
    return svc?.durationMin ?? 30;
  }, [services, serviceId]);

  useEffect(() => {
    if (!preferredDate || isSunday) {
      setAvailableSlots([]);
      setSelectedHour("");
      return;
    }
    let active = true;
    setLoadingSlots(true);
    fetch(
      `/api/calendar/slots?date=${encodeURIComponent(preferredDate)}&duration=${encodeURIComponent(String(selectedServiceDuration))}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { slots?: AvailableSlot[] } | null) => {
        if (!active) return;
        const list = data?.slots ?? [];
        setAvailableSlots(list);
        setSelectedHour((prev) =>
          list.some((s) => s.time === prev && s.available) ? prev : ""
        );
      })
      .catch(() => {
        if (active) setAvailableSlots([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [preferredDate, isSunday, selectedServiceDuration]);

  const phoneError =
    touched.phone || (phone.trim().length > 0 && phone.trim() !== "+380")
      ? validatePhoneInput(phone, "uk")
      : null;

  const handleDateChange = (nextDate: string) => {
    setDateError(null);
    if (!nextDate) {
      setPreferredDate("");
      return;
    }

    if (nextDate < minDate) {
      setDateError("Оберіть сьогоднішню або майбутню дату.");
      setPreferredDate("");
      return;
    }

    const day = getDayOfWeek(nextDate);
    if (day === 0) {
      setDateError("Неділя — вихідний день. Оберіть іншу дату.");
      setPreferredDate("");
      return;
    }

    setPreferredDate(nextDate);
    setSelectedHour("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setTouched({ phone: true });

    const nextPhoneErr = validatePhoneInput(phone, "uk");
    if (!fullName.trim() || nextPhoneErr) {
      setError(
        !fullName.trim() ? "Будь ласка, вкажіть ваше ім'я та прізвище." : nextPhoneErr
      );
      return;
    }

    if (preferredDate && (preferredDate < minDate || isSunday)) {
      setError("Будь ласка, оберіть коректну робочу дату (Пн–Сб).");
      return;
    }

    const formattedPreferredDate = preferredDate
      ? selectedHour
        ? `${preferredDate} (${selectedHour})`
        : preferredDate
      : "Не вказано";

    const isUnsureService = serviceId === "unsure";

    setSubmitting(true);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          serviceId: isUnsureService ? undefined : serviceId || undefined,
          doctorId: doctorId || undefined,
          subject: isUnsureService ? "Не знаю, порадьте послугу" : undefined,
          preferredDate: formattedPreferredDate,
          message: message.trim() || undefined,
          source: "contact_page",
          website,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Не вдалося надіслати заявку.");
      }

      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не вдалося надіслати заявку.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="relative overflow-hidden rounded-[28px] bg-[#f4f5f7] p-8 text-center sm:p-12">
        <Confetti autoFire className="z-0" />
        <div className="relative z-10">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#e6efff] text-brand animate-[popIn_320ms_cubic-bezier(0.22,1,0.36,1)]">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-2xl font-normal tracking-[-0.02em] text-ink">
            Заявку успішно надіслано
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">
            Дякуємо, <span className="font-medium text-ink">{fullName}</span>! Адміністратор
            зателефонує на <span className="font-medium text-ink">{phone}</span> протягом години в
            робочий час.
          </p>
          <div className="mt-6">
            <PillButton
              variant="outline"
              size="md"
              dot={false}
              onClick={() => {
                setSubmitted(false);
                setFullName("");
                setPhone("+380");
                setServiceId(services[0]?.id || "unsure");
                setDoctorId("");
                setPreferredDate("");
                setSelectedHour("");
                setAvailableSlots([]);
                setDateError(null);
                setMessage("");
              }}
            >
              Надіслати ще одну заявку
            </PillButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[28px] bg-[#f4f5f7] p-6 sm:p-9 lg:p-10">
      <h2 className="text-3xl font-normal tracking-[-0.03em] text-ink sm:text-[2.25rem]">
        Запис та звернення.
      </h2>
      <p className="mt-2 text-sm text-ink-muted sm:text-[0.95rem]">
        Залиште контакт для запису на прийом або напишіть своє запитання.
      </p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
        <input
          type="text"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-name" className="mb-1.5 block text-xs font-semibold text-ink">
              Ім&apos;я та прізвище
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Олена Коваль"
              className="w-full rounded-xl border border-border-subtle/80 bg-white px-4 py-3 text-base text-ink shadow-[0_1px_2px_rgba(11,12,15,0.03)] placeholder:text-ink-placeholder transition-[border-color,box-shadow] duration-200 hover:border-brand/40 focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="contact-phone" className="mb-1.5 block text-xs font-semibold text-ink">
              Номер телефону
            </label>
            <input
              id="contact-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
              aria-invalid={Boolean(phoneError)}
              placeholder="+380 67 000 00 00"
              className={`w-full rounded-xl border bg-white px-4 py-3 text-base text-ink shadow-[0_1px_2px_rgba(11,12,15,0.03)] placeholder:text-ink-placeholder focus:outline-none transition-[border-color,box-shadow] duration-200 sm:text-sm ${
                phoneError
                  ? "border-danger ring-4 ring-danger/12 focus:border-danger"
                  : "border-border-subtle/80 hover:border-brand/40 focus:border-brand focus:ring-4 focus:ring-brand/10"
              }`}
            />
            {phoneError ? (
              <p className="mt-1 text-xs font-medium text-danger" role="alert">
                {phoneError}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-service" className="mb-1.5 block text-xs font-semibold text-ink">
              Оберіть послугу
            </label>
            <ServiceSelect
              id="contact-service"
              value={serviceId}
              options={serviceOptions}
              onChange={setServiceId}
              placeholder="Оберіть послугу"
              ariaLabel="Оберіть послугу"
            />
          </div>

          <div>
            <label htmlFor="contact-date" className="mb-1.5 block text-xs font-semibold text-ink">
              Бажана дата <span className="font-normal text-ink-muted">(необов&apos;язково)</span>
            </label>
            <DatePicker
              id="contact-date"
              value={preferredDate}
              minDate={minDate}
              onChange={handleDateChange}
              hasError={Boolean(dateError)}
              isUk
            />
            {dateError ? (
              <p className="mt-1 text-xs font-medium text-danger" role="alert">
                {dateError}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <TimeSlotPicker
            hasDate={Boolean(preferredDate && !isSunday)}
            loading={loadingSlots}
            slots={availableSlots}
            value={selectedHour}
            onChange={setSelectedHour}
            isUk
          />
        </div>

        {isSaturday ? (
          <p className="text-xs text-ink-muted">У суботу працюємо 09:00–14:00.</p>
        ) : null}

        {doctors.length > 0 ? (
          <div>
            <label htmlFor="contact-doctor" className="mb-1.5 block text-xs font-semibold text-ink">
              Лікар <span className="font-normal text-ink-muted">(необов&apos;язково)</span>
            </label>
            <ServiceSelect
              id="contact-doctor"
              value={doctorId}
              options={doctorOptions}
              onChange={setDoctorId}
              placeholder="Перший доступний спеціаліст"
              ariaLabel="Оберіть лікаря"
            />
          </div>
        ) : null}

        <div>
          <label htmlFor="contact-message" className="mb-1.5 block text-xs font-semibold text-ink">
            Коментар або запитання{" "}
            <span className="font-normal text-ink-muted">(необов&apos;язково)</span>
          </label>
          <textarea
            id="contact-message"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Напишіть побажання або запитання..."
            className="w-full resize-none rounded-xl border border-border-subtle/80 bg-white px-4 py-3 text-base text-ink shadow-[0_1px_2px_rgba(11,12,15,0.03)] placeholder:text-ink-placeholder transition-[border-color,box-shadow] duration-200 hover:border-brand/40 focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none sm:text-sm"
          />
        </div>

        {error ? (
          <p
            className="rounded-xl bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <PillButton
          type="submit"
          variant="primary"
          size="lg"
          dot={false}
          disabled={submitting}
          className="mt-2 w-full py-3.5"
        >
          {submitting ? "Надсилаємо..." : "Надіслати заявку"}
        </PillButton>

        <p className="text-center text-xs text-ink-muted">
          Передзвонимо протягом години в робочий час.
        </p>
      </form>
    </div>
  );
}
