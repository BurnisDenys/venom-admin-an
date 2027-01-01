"use client";

import { CheckCircle2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { validateEmailInput } from "@/lib/form-validation";

export function FooterSubscribeForm({ locale = "uk" }: { locale?: "en" | "uk" }) {
  const isUk = locale === "uk";
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const liveError =
    touched || email.trim().length > 0
      ? validateEmailInput(email, { required: true, locale })
      : null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setTouched(true);

    const validationErr = validateEmailInput(email, { required: true, locale });
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = (await response.json().catch(() => null)) as
        | { message?: string; error?: string }
        | null;

      if (!response.ok) {
        throw new Error(
          data?.error || (isUk ? "Не вдалося підписатися." : "Could not subscribe.")
        );
      }

      setMessage(
        data?.message ||
          (isUk ? "Дякуємо за підписку на оновлення!" : "Thank you for subscribing.")
      );
      setEmail("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isUk
            ? "Не вдалося підписатися."
            : "Could not subscribe."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (message) {
    return (
      <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-medium text-white backdrop-blur-sm">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5ea0ff]" aria-hidden="true" />
        <span>{message}</span>
      </p>
    );
  }

  return (
    <div className="max-w-sm">
      <form
        onSubmit={handleSubmit}
        className={`flex items-center gap-1.5 rounded-full border bg-white/[0.06] p-1 backdrop-blur-sm transition-colors sm:gap-2 sm:p-1.5 ${
          liveError || error
            ? "border-rose-400 ring-2 ring-rose-400/25"
            : "border-white/15 focus-within:border-white/35"
        }`}
        noValidate
      >
        <input
          type="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
          }}
          onBlur={() => setTouched(true)}
          aria-invalid={Boolean(liveError || error)}
          placeholder={isUk ? "Введіть ваш email" : "Enter your email"}
          aria-label={isUk ? "Email для оновлень клініки" : "Email address for clinic updates"}
          className="min-w-0 flex-1 bg-transparent px-3 py-2 text-xs text-white placeholder:text-white/50 focus:outline-none sm:px-4 sm:text-sm"
        />
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-brand-hover disabled:opacity-60 sm:gap-2 sm:px-5 sm:py-2.5 sm:text-sm"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
          <span>{submitting ? "..." : isUk ? "Підписатися" : "Subscribe"}</span>
        </button>
      </form>
      {error || liveError ? (
        <p className="mt-2 pl-4 text-xs text-rose-300" role="alert">
          {error || liveError}
        </p>
      ) : (
        <p className="mt-2 pl-4 text-[11px] text-white/50">
          {isUk
            ? "Корисні статті лікарів та важливі новини клініки — без спаму."
            : "Doctor insights and clinic updates — no spam."}
        </p>
      )}
    </div>
  );
}
