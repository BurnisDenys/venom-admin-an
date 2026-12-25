"use client";

import { CheckCircle2, ChevronDown } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Confetti } from "@/components/ui/Confetti";
import { PillButton } from "@/components/ui/PillButton";
import { TimeSlotToggle, type TimeSlot } from "@/components/ui/TimeSlotToggle";
import { validatePhoneInput } from "@/lib/form-validation";
import type { Doctor, LeadSource, ServiceItem } from "@/lib/types";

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
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.getDay(); // 0 = Sun, 6 = Sat
}

type BookingFormProps = {
  services: ServiceItem[];
  doctors: Doctor[];
  source?: LeadSource;
  defaultServiceId?: string;
  defaultDoctorId?: string;
  heading?: string;
  subtitle?: string;
  locale?: "en" | "uk";
  showDoctorSelect?: boolean;
  className?: string;
};

export function BookingForm({
  services,
  doctors,
  source = "booking_page",
  defaultServiceId = "",
  defaultDoctorId = "",
  heading,
  subtitle,
  locale = "en",
  showDoctorSelect = true,
  className = "",
}: BookingFormProps) {
  const isUk = locale === "uk";
  const resolvedHeading = heading ?? (isUk ? "Записатись на прийом" : "Request an Appointment");
  const resolvedSubtitle =
    subtitle ??
    (isUk
      ? "Це займе лише хвилину. Без передоплати."
      : "It only takes a minute. No payment required.");

  const minDate = useMemo(() => getTodayIsoDate(), []);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("+380");
  const [serviceId, setServiceId] = useState(defaultServiceId || services[0]?.id || "unsure");
  const [doctorId, setDoctorId] = useState(defaultDoctorId);
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState<TimeSlot>("morning");
  const [website, setWebsite] = useState("");
  const [touched, setTouched] = useState<{ phone?: boolean }>({});
  const [dateError, setDateError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const selectedDay = getDayOfWeek(preferredDate);
  const isSaturday = selectedDay === 6;
  const isSunday = selectedDay === 0;

  const phoneError =
    touched.phone || (phone.trim().length > 0 && phone.trim() !== "+380")
      ? validatePhoneInput(phone, locale)
      : null;

  const handleDateChange = (nextDate: string) => {
    setDateError(null);
    if (!nextDate) {
      setPreferredDate("");
      return;
    }

    if (nextDate < minDate) {
      setDateError(
        isUk
          ? "Оберіть сьогоднішню або майбутню дату."
          : "Please select today or a future date."
      );
      setPreferredDate("");
      return;
    }

    const day = getDayOfWeek(nextDate);
    if (day === 0) {
      setDateError(
        isUk
          ? "Неділя — вихідний день. Оберіть іншу дату."
          : "Sunday is closed. Please choose another date."
      );
      setPreferredDate("");
      return;
    }

    setPreferredDate(nextDate);
    if (day === 6 && preferredTime === "afternoon") {
      setPreferredTime("morning");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setTouched({ phone: true });

    const nextPhoneErr = validatePhoneInput(phone, locale);
    if (!fullName.trim() || nextPhoneErr) {
      setError(
        !fullName.trim()
          ? isUk
            ? "Будь ласка, введіть ваше ім'я та прізвище."
            : "Please enter your full name."
          : nextPhoneErr
      );
      return;
    }

    if (preferredDate && (preferredDate < minDate || isSunday)) {
      setError(
        isUk
          ? "Будь ласка, оберіть коректну робочу дату (Пн–Сб)."
          : "Please select a valid working date (Mon–Sat)."
      );
      return;
    }

    const timeLabel =
      preferredTime === "morning"
        ? isUk
          ? "зранку"
          : "morning"
        : isUk
          ? "після обіду"
          : "afternoon";

    const formattedPreferredDate = preferredDate
      ? `${preferredDate} (${timeLabel})`
      : isUk
        ? `Не вказано (${timeLabel})`
        : `Not specified (${timeLabel})`;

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
          preferredDate: formattedPreferredDate,
          subject: isUnsureService
            ? isUk
              ? "Не знаю, порадьте послугу"
              : "Not sure, please advise"
            : undefined,
          source,
          website,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(
          data?.error ||
            (isUk
              ? "Не вдалося надіслати заявку. Будь ласка, спробуйте ще раз."
              : "Could not submit your request. Please try again.")
        );
      }

      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isUk
            ? "Не вдалося надіслати заявку."
            : "Could not submit your request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div
        className={`relative overflow-hidden rounded-[2rem] border border-border-subtle/70 bg-[#f3f4f6] p-8 text-center sm:p-10 ${className}`}
      >
        <Confetti autoFire className="z-0" />
        <div className="relative z-10">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-brand animate-[popIn_320ms_cubic-bezier(0.22,1,0.36,1)]">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-2xl font-semibold tracking-tight text-ink">
            {isUk ? "Заявку успішно надіслано" : "Appointment requested"}
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-body">
            {isUk ? (
              <>
                Дякуємо, <span className="font-medium text-ink">{fullName}</span>. Адміністратор
                зателефонує на <span className="font-medium text-ink">{phone}</span> протягом години
                в робочий час, щоб підтвердити зручний час.
              </>
            ) : (
              <>
                Thank you, <span className="font-medium text-ink">{fullName}</span>. Our clinic desk
                will call <span className="font-medium text-ink">{phone}</span> within an hour during
                business hours to confirm your visit time.
              </>
            )}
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
                setPreferredDate("");
                setPreferredTime("morning");
                setDateError(null);
              }}
            >
              {isUk ? "Надіслати ще одну заявку" : "Submit another request"}
            </PillButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-[1.75rem] bg-[#f4f5f7] p-6 sm:p-8 lg:p-9 ${className}`}>
      <h3 className="text-2xl font-normal leading-tight tracking-[-0.025em] text-ink sm:text-[1.75rem]">
        {resolvedHeading}
      </h3>
      <p className="mt-1 text-sm text-ink-muted">{resolvedSubtitle}</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        {/* Honeypot for spam bots */}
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

        {/* Row 1: Name & Phone */}
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`booking-name-${source}`}
              className="mb-1.5 block text-[0.8125rem] font-medium text-ink"
            >
              {isUk ? "Ім'я та прізвище" : "Full Name"}
            </label>
            <input
              id={`booking-name-${source}`}
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={isUk ? "Олена Коваль" : "Olena Koval"}
              className="w-full rounded-xl border border-transparent bg-white px-4 py-3 text-sm text-ink shadow-[0_1px_2px_rgba(11,12,15,0.03)] placeholder:text-ink-placeholder focus:border-brand focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor={`booking-phone-${source}`}
              className="mb-1.5 block text-[0.8125rem] font-medium text-ink"
            >
              {isUk ? "Номер телефону" : "Phone Number"}
            </label>
            <input
              id={`booking-phone-${source}`}
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
              aria-invalid={Boolean(phoneError)}
              placeholder="+38 067 000 00 00"
              className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink shadow-[0_1px_2px_rgba(11,12,15,0.03)] placeholder:text-ink-placeholder focus:outline-none transition-colors ${
                phoneError
                  ? "border-danger ring-2 ring-danger/20 focus:border-danger"
                  : "border-transparent focus:border-brand"
              }`}
            />
            {phoneError ? (
              <p className="mt-1 text-xs font-medium text-danger" role="alert">
                {phoneError}
              </p>
            ) : null}
          </div>
        </div>

        {/* Row 2: Service & Date */}
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`booking-service-${source}`}
              className="mb-1.5 block text-[0.8125rem] font-medium text-ink"
            >
              {isUk ? "Оберіть послугу" : "Select Service"}
            </label>
            <div className="relative">
              <select
                id={`booking-service-${source}`}
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="w-full appearance-none rounded-xl border border-transparent bg-white py-3 pl-4 pr-10 text-sm text-ink shadow-[0_1px_2px_rgba(11,12,15,0.03)] focus:border-brand focus:outline-none"
              >
                <option value="unsure">
                  {isUk ? "Не знаю, порадьте" : "Not sure, please advise"}
                </option>
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.title}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`booking-date-${source}`}
              className="mb-1.5 block text-[0.8125rem] font-medium text-ink"
            >
              {isUk ? "Бажана дата" : "Preferred Date"}
            </label>
            <input
              id={`booking-date-${source}`}
              type="date"
              min={minDate}
              value={preferredDate}
              onChange={(e) => handleDateChange(e.target.value)}
              aria-invalid={Boolean(dateError)}
              className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink shadow-[0_1px_2px_rgba(11,12,15,0.03)] focus:outline-none transition-colors ${
                dateError
                  ? "border-danger ring-2 ring-danger/20 focus:border-danger"
                  : "border-transparent focus:border-brand"
              }`}
            />
            {dateError ? (
              <p className="mt-1 text-xs font-medium text-danger" role="alert">
                {dateError}
              </p>
            ) : null}
          </div>
        </div>

        {/* Time of day preference */}
        <div>
          <TimeSlotToggle
            value={preferredTime}
            onChange={setPreferredTime}
            disabledAfternoon={isSaturday}
            isUk={isUk}
          />
          {isSaturday ? (
            <p className="mt-1.5 text-xs text-ink-muted">
              {isUk
                ? "У суботу працюємо 09:00–14:00 (доступний запис лише зранку)."
                : "On Saturdays we are open 09:00–14:00 (morning only)."}
            </p>
          ) : null}
        </div>

        {showDoctorSelect ? (
          <div>
            <label
              htmlFor={`booking-doctor-${source}`}
              className="mb-2 block text-[0.8125rem] font-semibold text-ink"
            >
              {isUk ? "Лікар" : "Specialist"}{" "}
              <span className="font-normal text-ink-muted">
                {isUk ? "(необов'язково)" : "(optional)"}
              </span>
            </label>
            <div className="relative">
              <select
                id={`booking-doctor-${source}`}
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                className="w-full appearance-none rounded-2xl border border-transparent bg-white py-3.5 pl-4 pr-10 text-sm text-ink shadow-[0_1px_2px_rgba(11,12,15,0.03)] focus:border-brand focus:outline-none"
              >
                <option value="">
                  {isUk ? "Перший доступний спеціаліст" : "First available specialist"}
                </option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.fullName} — {doctor.specialtyBadge}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
            </div>
          </div>
        ) : null}

        {error ? (
          <p
            className="rounded-xl bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <div className="pt-1">
          <PillButton
            type="submit"
            variant="primary"
            size="lg"
            dot={false}
            disabled={submitting}
            className="w-full py-3.5 text-[0.9375rem] font-medium"
          >
            {submitting
              ? isUk
                ? "Надсилаємо..."
                : "Sending request..."
              : isUk
                ? "Надіслати заявку"
                : "Request Appointment"}
          </PillButton>
        </div>

        <p className="text-center text-xs text-ink-muted">
          {isUk
            ? "Передзвонимо протягом години в робочий час."
            : "We'll call you back within an hour during business hours."}
        </p>
      </form>
    </div>
  );
}
