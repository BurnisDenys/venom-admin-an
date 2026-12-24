"use client";

import { CheckCircle2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Confetti } from "@/components/ui/Confetti";
import { PillButton } from "@/components/ui/PillButton";
import { validateEmailInput, validatePhoneInput } from "@/lib/form-validation";

export function ContactForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [touched, setTouched] = useState<{ email?: boolean; phone?: boolean }>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const emailError =
    touched.email || email.trim().length > 0
      ? validateEmailInput(email, { required: false, locale: "uk" })
      : null;
  const phoneError =
    touched.phone || phone.trim().length > 0 ? validatePhoneInput(phone, "uk") : null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setTouched({ email: true, phone: true });

    const nextEmailErr = validateEmailInput(email, { required: false, locale: "uk" });
    const nextPhoneErr = validatePhoneInput(phone, "uk");

    if (!fullName.trim() || nextPhoneErr || nextEmailErr) {
      setError(
        !fullName.trim()
          ? "Будь ласка, вкажіть ваше ім'я та прізвище."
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
          email: email.trim() || undefined,
          phone: phone.trim(),
          subject: subject.trim() || undefined,
          message: message.trim() || undefined,
          source: "contact_page",
          website,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Не вдалося надіслати повідомлення.");
      }

      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не вдалося надіслати повідомлення.");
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
            Повідомлення надіслано
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">
            Дякуємо за звернення! Наш адміністратор зв&apos;яжеться з вами у робочий час.
          </p>
          <div className="mt-6">
            <PillButton
              variant="outline"
              size="md"
              dot={false}
              onClick={() => {
                setSubmitted(false);
                setFullName("");
                setEmail("");
                setPhone("");
                setSubject("");
                setMessage("");
              }}
            >
              Надіслати ще повідомлення
            </PillButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[28px] bg-[#f4f5f7] p-6 sm:p-9 lg:p-10">
      <h2 className="text-3xl font-normal tracking-[-0.03em] text-ink sm:text-[2.25rem]">
        Напишіть нам.
      </h2>
      <p className="mt-2 text-sm text-ink-muted sm:text-[0.95rem]">
        Заповніть форму — і ми зв&apos;яжемося з вами якнайшвидше.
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
            className="w-full rounded-xl border border-transparent bg-white px-4 py-3 text-sm text-ink placeholder:text-ink-placeholder focus:border-brand focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-email" className="mb-1.5 block text-xs font-semibold text-ink">
              Електронна пошта
            </label>
            <input
              id="contact-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              aria-invalid={Boolean(emailError)}
              placeholder="name@email.com"
              className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink placeholder:text-ink-placeholder focus:outline-none transition-colors ${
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
              placeholder="+38 067 000 00 00"
              className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink placeholder:text-ink-placeholder focus:outline-none transition-colors ${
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

        <div>
          <label htmlFor="contact-subject" className="mb-1.5 block text-xs font-semibold text-ink">
            Тема
          </label>
          <input
            id="contact-subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Чим можемо допомогти?"
            className="w-full rounded-xl border border-transparent bg-white px-4 py-3 text-sm text-ink placeholder:text-ink-placeholder focus:border-brand focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="contact-message" className="mb-1.5 block text-xs font-semibold text-ink">
            Ваше повідомлення
          </label>
          <textarea
            id="contact-message"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Напишіть ваше запитання тут"
            className="w-full resize-none rounded-xl border border-transparent bg-white px-4 py-3 text-sm text-ink placeholder:text-ink-placeholder focus:border-brand focus:outline-none"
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
          disabled={submitting}
          className="mt-2 w-full py-3.5"
        >
          {submitting ? "Надсилаємо..." : "Надіслати повідомлення"}
        </PillButton>
      </form>
    </div>
  );
}
