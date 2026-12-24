"use client";

import { CheckCircle2, ChevronDown } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Confetti } from "@/components/ui/Confetti";
import { PillButton } from "@/components/ui/PillButton";
import { validateEmailInput, validatePhoneInput } from "@/lib/form-validation";
import type { Doctor, LeadSource, ServiceItem } from "@/lib/types";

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

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceId, setServiceId] = useState(defaultServiceId || services[0]?.id || "");
  const [doctorId, setDoctorId] = useState(defaultDoctorId);
  const [preferredDate, setPreferredDate] = useState("");
  const [website, setWebsite] = useState("");
  const [touched, setTouched] = useState<{ email?: boolean; phone?: boolean }>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const emailError =
    touched.email || email.trim().length > 0
      ? validateEmailInput(email, { required: false, locale })
      : null;
  const phoneError =
    touched.phone || phone.trim().length > 0 ? validatePhoneInput(phone, locale) : null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setTouched({ email: true, phone: true });

    const nextEmailErr = validateEmailInput(email, { required: false, locale });
    const nextPhoneErr = validatePhoneInput(phone, locale);

    if (!fullName.trim() || nextPhoneErr || nextEmailErr) {
      setError(
        !fullName.trim()
          ? isUk
            ? "Будь ласка, введіть ваше ім'я та прізвище."
            : "Please enter your full name."
          : nextPhoneErr || nextEmailErr
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          serviceId: serviceId || undefined,
          doctorId: doctorId || undefined,
          preferredDate: preferredDate || undefined,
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
                клініки зателефонує на <span className="font-medium text-ink">{phone}</span> для
                підтвердження зручного часу.
              </>
            ) : (
              <>
                Thank you, <span className="font-medium text-ink">{fullName}</span>. Our clinic desk
                will call <span className="font-medium text-ink">{phone}</span> to confirm your visit
                time.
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
                setPhone("");
                setEmail("");
                setPreferredDate("");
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
    <div
      className={`rounded-[1.75rem] bg-[#f4f5f7] p-6 sm:p-8 lg:p-9 ${className}`}
    >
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

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`booking-email-${source}`}
              className="mb-1.5 block text-[0.8125rem] font-medium text-ink"
            >
              {isUk ? "Електронна пошта" : "Email Address"}
            </label>
            <input
              id={`booking-email-${source}`}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              aria-invalid={Boolean(emailError)}
              placeholder="name@email.com"
              className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink shadow-[0_1px_2px_rgba(11,12,15,0.03)] placeholder:text-ink-placeholder focus:outline-none transition-colors ${
                emailError
                  ? "border-danger ring-2 ring-danger/20 focus:border-danger"
                  : "border-transparent focus:border-brand"
              }`}
            />
            {emailError ? (
              <p className="mt-1 text-xs font-medium text-danger" role="alert">
                {emailError}
              </p>
            ) : null}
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
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              className="w-full rounded-xl border border-transparent bg-white px-4 py-3 text-sm text-ink shadow-[0_1px_2px_rgba(11,12,15,0.03)] focus:border-brand focus:outline-none"
            />
          </div>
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
            ? "Зв'яжемося з вами для підтвердження запису."
            : "Our team will contact you shortly to confirm your appointment."}
        </p>
      </form>
    </div>
  );
}
