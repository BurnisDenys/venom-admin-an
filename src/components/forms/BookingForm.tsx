"use client";

import { CheckCircle2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Confetti, type ConfettiRef } from "@/components/ui/Confetti";
import { DatePicker } from "@/components/ui/DatePicker";
import { PillButton } from "@/components/ui/PillButton";
import { ServiceSelect } from "@/components/ui/ServiceSelect";
import { TimeSlotPicker, type AvailableSlot } from "@/components/ui/TimeSlotPicker";
import { validatePhoneInput } from "@/lib/form-validation";
import { filterDoctorsForService } from "@/lib/directions";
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

const EXTRA_CLINIC_SERVICES_UK: Array<{ value: string; label: string }> = [
  { value: "extra:therapist-consult", label: "Консультація терапевта" },
  { value: "extra:neurologist-consult", label: "Консультація невролога" },
  { value: "extra:endocrinologist-consult", label: "Консультація ендокринолога" },
  { value: "extra:vascular-surgeon-consult", label: "Консультація судинного хірурга" },
  { value: "extra:traumatologist-consult", label: "Консультація травматолога-ортопеда" },
  { value: "extra:urologist-consult", label: "Консультація уролога" },
  { value: "extra:gynecologist-consult", label: "Консультація гінеколога / онкогінеколога" },
  { value: "extra:oncologist-consult", label: "Консультація онколога" },
  { value: "extra:leg-vessels-us", label: "УЗД вен і артерій нижніх кінцівок" },
  { value: "extra:neck-vessels-us", label: "УЗД судин шиї" },
  { value: "extra:kidney-bladder-us", label: "УЗД нирок і сечового міхура" },
  { value: "extra:pelvis-us", label: "УЗД органів малого таза" },
  { value: "extra:breast-us", label: "УЗД молочних залоз" },
  { value: "extra:prostate-us", label: "УЗД передміхурової залози" },
  { value: "extra:lymph-nodes-us", label: "УЗД лімфатичних вузлів" },
  { value: "extra:soft-tissue-us", label: "УЗД м'яких тканин і м'язів" },
  { value: "extra:liver-elastography", label: "Еластографія печінки" },
  { value: "extra:dermatoscopy", label: "Дерматоскопія" },
  { value: "extra:skin-lesion-removal", label: "Видалення новоутворень шкіри" },
  { value: "extra:us-guided-blockade", label: "Блокади та ін'єкції під контролем УЗД" },
  { value: "extra:injections", label: "Внутрішньовенні та внутрішньом'язові ін'єкції" },
];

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

  const serviceOptions = useMemo(() => {
    const dbOptions = services.map((service) => ({
      value: service.id,
      label: service.title,
    }));

    if (!isUk) {
      return [
        { value: "unsure", label: "Not sure, please advise" },
        ...dbOptions,
      ];
    }

    const existingLabels = new Set(
      dbOptions.map((item) => item.label.trim().toLowerCase())
    );
    const extraOptions = EXTRA_CLINIC_SERVICES_UK.filter(
      (item) => !existingLabels.has(item.label.trim().toLowerCase())
    );

    return [
      { value: "unsure", label: "Не знаю, порадьте" },
      ...dbOptions,
      ...extraOptions,
    ];
  }, [services, isUk]);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("+380");
  const [serviceId, setServiceId] = useState(defaultServiceId || services[0]?.id || "unsure");
  const [doctorId, setDoctorId] = useState(defaultDoctorId);
  const [preferredDate, setPreferredDate] = useState("");
  const successCardRef = useRef<HTMLDivElement>(null);
  const confettiRef = useRef<ConfettiRef>(null);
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
  const selectedServiceTitle = useMemo(() => {
    if (serviceId === "unsure") return "";
    return (
      selectedServiceItem?.title ??
      serviceOptions.find((opt) => opt.value === serviceId)?.label ??
      ""
    );
  }, [serviceId, selectedServiceItem, serviceOptions]);

  const filteredDoctors = useMemo(
    () => filterDoctorsForService(doctors, selectedServiceTitle, selectedServiceItem?.category),
    [doctors, selectedServiceTitle, selectedServiceItem?.category]
  );

  const doctorOptions = useMemo(
    () => [
      {
        value: "",
        label: isUk ? "Перший доступний спеціаліст" : "First available specialist",
      },
      ...filteredDoctors.map((doctor) => ({
        value: doctor.id,
        label: doctor.fullName,
        meta: doctor.specialtyBadge,
      })),
    ],
    [filteredDoctors, isUk]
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
      .then(
        (
          data: {
            slots?: Array<{
              time: string;
              available: boolean;
              reason: "booked" | "google" | "past" | null;
            }>;
          } | null
        ) => {
          if (!active) return;
          const list = data?.slots ?? [];
          setAvailableSlots(list);
          setSelectedHour((prev) =>
            list.some((s) => s.time === prev && s.available) ? prev : ""
          );
        }
      )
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
    setSelectedHour("");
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

    const formattedPreferredDate = preferredDate
      ? selectedHour
        ? `${preferredDate} (${selectedHour})`
        : preferredDate
      : isUk
        ? "Не вказано"
        : "Not specified";

    const isUnsureService = serviceId === "unsure";
    const isExtraService = serviceId.startsWith("extra:");
    const selectedOption = serviceOptions.find((opt) => opt.value === serviceId);

    setSubmitting(true);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          serviceId: isUnsureService || isExtraService ? undefined : serviceId || undefined,
          doctorId: doctorId || undefined,
          preferredDate: formattedPreferredDate,
          subject: isUnsureService
            ? isUk
              ? "Не знаю, порадьте послугу"
              : "Not sure, please advise"
            : isExtraService
              ? selectedOption?.label
              : undefined,
          message: message.trim() || undefined,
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
      window.requestAnimationFrame(() => {
        successCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        window.setTimeout(() => {
          confettiRef.current?.fire({
            particleCount: 75,
            spread: 85,
            origin: { x: 0.5, y: 0.55 },
          });
        }, 240);
      });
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
        ref={successCardRef}
        className={`relative scroll-mt-28 overflow-hidden rounded-[2rem] border border-border-subtle/70 bg-[#f3f4f6] p-8 text-center sm:p-10 ${className}`}
      >
        <Confetti ref={confettiRef} autoFire className="z-0" />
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
                setSelectedHour("");
                setAvailableSlots([]);
                setMessage("");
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
              className="w-full rounded-xl border border-border-subtle/80 bg-white px-4 py-3 text-base text-ink shadow-[0_1px_2px_rgba(11,12,15,0.03)] placeholder:text-ink-placeholder transition-[border-color,box-shadow] duration-200 hover:border-brand/40 focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none sm:text-sm"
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

        {/* Row 2: Service & Date */}
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`booking-service-${source}`}
              className="mb-1.5 block text-[0.8125rem] font-medium text-ink"
            >
              {isUk ? "Оберіть послугу" : "Select Service"}
            </label>
            <ServiceSelect
              id={`booking-service-${source}`}
              value={serviceId}
              options={serviceOptions}
              onChange={setServiceId}
              placeholder={isUk ? "Оберіть послугу" : "Select service"}
              ariaLabel={isUk ? "Оберіть послугу" : "Select Service"}
            />
          </div>

          <div>
            <label
              htmlFor={`booking-date-${source}`}
              className="mb-1.5 block text-[0.8125rem] font-medium text-ink"
            >
              {isUk ? "Бажана дата" : "Preferred Date"}
            </label>
            <DatePicker
              id={`booking-date-${source}`}
              value={preferredDate}
              minDate={minDate}
              onChange={handleDateChange}
              hasError={Boolean(dateError)}
              isUk={isUk}
            />
            {dateError ? (
              <p className="mt-1 text-xs font-medium text-danger" role="alert">
                {dateError}
              </p>
            ) : null}
          </div>
        </div>

        {/* Live available hour picker */}
        <div>
          <TimeSlotPicker
            hasDate={Boolean(preferredDate && !isSunday)}
            loading={loadingSlots}
            slots={availableSlots}
            value={selectedHour}
            onChange={setSelectedHour}
            isUk={isUk}
          />
          {isSaturday ? (
            <p className="mt-1.5 text-xs text-ink-muted">
              {isUk
                ? "У суботу працюємо 09:00–14:00."
                : "On Saturdays we are open 09:00–14:00."}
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
            <ServiceSelect
              id={`booking-doctor-${source}`}
              value={doctorId}
              options={doctorOptions}
              onChange={setDoctorId}
              placeholder={isUk ? "Перший доступний спеціаліст" : "First available specialist"}
              ariaLabel={isUk ? "Лікар" : "Specialist"}
            />
          </div>
        ) : null}

        <div>
          <label
            htmlFor={`booking-message-${source}`}
            className="mb-1.5 block text-[0.8125rem] font-medium text-ink"
          >
            {isUk ? "Коментар або запитання" : "Comment or question"}{" "}
            <span className="font-normal text-ink-muted">
              {isUk ? "(необов'язково)" : "(optional)"}
            </span>
          </label>
          <textarea
            id={`booking-message-${source}`}
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={
              isUk
                ? "Напишіть побажання або запитання..."
                : "Share any questions or preferences..."
            }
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
