"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, RefreshCw, Search } from "lucide-react";
import { PillButton, PillLink } from "@/components/ui/PillButton";

export type SupportedErrorCode =
  | "400"
  | "401"
  | "403"
  | "404"
  | "410"
  | "429"
  | "500"
  | "501"
  | "502"
  | "503"
  | "504"
  | "505"
  | string;

const ERROR_COPY: Record<
  string,
  { badge: string; title: string; description: string; hint?: string }
> = {
  "400": {
    badge: "HTTP 400 · Некоректний запит",
    title: "Некоректний запит.",
    description:
      "Передано недійсні параметри або пошкоджений запит. Перевірте адресу чи поверніться на головну.",
  },
  "401": {
    badge: "HTTP 401 · Потрібна авторизація",
    title: "Потрібна авторизація.",
    description:
      "Ваша сесія завершилася або для перегляду цього розділу потрібно увійти в систему.",
  },
  "403": {
    badge: "HTTP 403 · Доступ заборонено",
    title: "Доступ обмежено.",
    description:
      "У вас немає прав для перегляду цієї сторінки. Поверніться на головну або зверніться до адміністратора.",
  },
  "404": {
    badge: "HTTP 404 · Сторінку не знайдено",
    title: "Ой, сторінку не знайдено.",
    description:
      "Можливо, посилання застаріло або сторінку переміщено. Скористайтеся пошуком або перейдіть до потрібного розділу.",
  },
  "410": {
    badge: "HTTP 410 · Ресурс видалено",
    title: "Сторінку видалено назавжди.",
    description:
      "Цей матеріал або розділ більше не існує та не буде відновлений. Скористайтеся актуальною навігацією сайту.",
  },
  "429": {
    badge: "HTTP 429 · Забагато запитів",
    title: "Перевищено ліміт запитів.",
    description:
      "Ви надіслали забагато запитів за короткий час. Зачекайте кілька секунд і спробуйте знову.",
  },
  "500": {
    badge: "HTTP 500 · Помилка сервера",
    title: "Внутрішня помилка сервера.",
    description:
      "Виникла непередбачена помилка на сервері. Спробуйте оновити сторінку або поверніться трохи пізніше.",
  },
  "501": {
    badge: "HTTP 501 · Не реалізовано",
    title: "Функція тимчасово недоступна.",
    description:
      "Цей розділ або метод ще не підтримується сервером. Скористайтеся основною навігацією сайту.",
  },
  "502": {
    badge: "HTTP 502 · Помилка шлюзу",
    title: "Тимчасовий збій з'єднання.",
    description:
      "Шлюз отримав некоректну відповідь від внутрішнього сервісу. Спробуйте оновити сторінку через кілька секунд.",
  },
  "503": {
    badge: "HTTP 503 · Технічні роботи",
    title: "Сервіс тимчасово недоступний.",
    description:
      "Ми оновлюємо сайт або проводимо технічне обслуговування, щоб зробити сервіс ще кращим.",
    hint: "Орієнтовний час відновлення — 10–15 хвилин.",
  },
  "504": {
    badge: "HTTP 504 · Час очікування",
    title: "Час очікування вичерпано.",
    description:
      "Сервер або зовнішній сервіс відповідає довше, ніж зазвичай. Повторіть запит через кілька секунд.",
  },
  "505": {
    badge: "HTTP 505 · Версія протоколу",
    title: "Непідтримувана версія протоколу.",
    description: "Оновіть браузер або спробуйте відкрити сторінку ще раз.",
  },
};

function PillBottleZero({
  className = "",
  accent = "#0b63f6",
  softFill = "#e8f0fe",
  tintFill = "#f5f8ff",
}: {
  className?: string;
  accent?: string;
  softFill?: string;
  tintFill?: string;
}) {
  return (
    <svg
      viewBox="0 0 220 175"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Cap lying on the left */}
      <rect x="6" y="114" width="84" height="22" rx="4" fill="#ffffff" stroke={accent} strokeWidth="3.5" />
      <rect x="12" y="136" width="72" height="7" rx="2" fill={softFill} stroke={accent} strokeWidth="2.5" />
      {[18, 26, 34, 42, 50, 58, 66, 74, 82].map((x) => (
        <line key={x} x1={x} y1="115" x2={x} y2="128" stroke={accent} strokeWidth="2" strokeLinecap="round" />
      ))}

      {/* Bottle body lying horizontally (forms the "0") */}
      <path
        d="M112 24 C86 24 68 48 68 78 C68 108 86 132 112 132 L176 132 C196 132 210 108 210 78 C210 48 196 24 176 24 Z"
        fill="#ffffff"
        stroke={accent}
        strokeWidth="4"
      />
      {/* Bottle neck ring */}
      <ellipse cx="110" cy="78" rx="34" ry="52" fill={tintFill} stroke={accent} strokeWidth="3.5" />
      <ellipse cx="110" cy="78" rx="24" ry="40" fill={softFill} stroke={accent} strokeWidth="2.5" />
      {/* Bottle thread lines */}
      <path d="M168 25 C186 35 194 56 194 78 C194 100 186 121 168 131" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />

      {/* Pills inside bottle */}
      <g transform="translate(96 58) rotate(-25)">
        <rect x="0" y="0" width="34" height="14" rx="7" fill="#ffffff" stroke={accent} strokeWidth="2.5" />
        <path d="M17 0 H27 A7 7 0 0 1 27 14 H17 Z" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="2" />
      </g>
      <g transform="translate(88 86) rotate(18)">
        <rect x="0" y="0" width="34" height="14" rx="7" fill="#ffffff" stroke={accent} strokeWidth="2.5" />
        <path d="M17 0 H27 A7 7 0 0 1 27 14 H17 Z" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="2" />
      </g>

      {/* Scattered pills spilling out */}
      <g transform="translate(64 104) rotate(-32)">
        <rect x="0" y="0" width="34" height="14" rx="7" fill="#ffffff" stroke={accent} strokeWidth="2.5" />
        <line x1="17" y1="0" x2="17" y2="14" stroke={accent} strokeWidth="2" />
        <circle cx="8" cy="5" r="1.5" fill={accent} />
      </g>
      <g transform="translate(46 144)">
        <rect x="0" y="0" width="36" height="15" rx="7.5" fill="#ffffff" stroke={accent} strokeWidth="2.5" />
        <path d="M18 0 H28.5 A7.5 7.5 0 0 1 28.5 15 H18 Z" fill={softFill} stroke={accent} strokeWidth="2" />
        <line x1="7" y1="5" x2="13" y2="5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
      </g>
      <g transform="translate(124 146)">
        <rect x="0" y="0" width="36" height="15" rx="7.5" fill="#ffffff" stroke={accent} strokeWidth="2.5" />
        <path d="M0 7.5 A7.5 7.5 0 0 1 7.5 0 H18 V15 H7.5 A7.5 7.5 0 0 1 0 7.5 Z" fill={accent} fillOpacity="0.15" stroke={accent} strokeWidth="2" />
        <line x1="23" y1="5" x2="29" y2="5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
      </g>
      <g transform="translate(168 118) rotate(22)">
        <rect x="0" y="0" width="30" height="13" rx="6.5" fill="#ffffff" stroke={accent} strokeWidth="2.5" />
        <line x1="15" y1="0" x2="15" y2="13" stroke={accent} strokeWidth="2" />
      </g>
    </svg>
  );
}

export function ErrorStateView({
  code = "404",
  title,
  description,
  onRetry,
}: {
  code?: SupportedErrorCode;
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const normalized = String(code);
  const is5xx = normalized.startsWith("5");
  const copy = ERROR_COPY[normalized] ?? ERROR_COPY["500"];
  const digits = normalized.split("");

  // 4xx = VenOM Brand Blue, 5xx = Distinct Rose-Crimson
  const accentHex = is5xx ? "#e11d48" : "#0b63f6";
  const softFillHex = is5xx ? "#ffe4e6" : "#e8f0fe";
  const tintFillHex = is5xx ? "#fff1f2" : "#f5f8ff";
  const badgeClass = is5xx
    ? "border-rose-200 bg-rose-50 text-rose-700"
    : "border-brand/20 bg-brand-soft text-brand";
  const digitColorClass = is5xx ? "text-[#e11d48]" : "text-brand";

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push("/services");
      return;
    }
    router.push(`/services?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <section className="relative flex min-h-[calc(100svh-140px)] items-center justify-center overflow-hidden bg-white px-4 py-10 sm:min-h-[76svh] sm:py-20">
      {/* Subtle medical dot/molecule backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-45"
        aria-hidden="true"
        style={{
          backgroundImage: is5xx
            ? "radial-gradient(#fecdd3 1.5px, transparent 1.5px), radial-gradient(#ffe4e6 1.5px, transparent 1.5px)"
            : "radial-gradient(#dbeafe 1.5px, transparent 1.5px), radial-gradient(#e8f0fe 1.5px, transparent 1.5px)",
          backgroundSize: "34px 34px",
          backgroundPosition: "0 0, 17px 17px",
        }}
      />

      <div className="container-clinic relative z-10 flex flex-col items-center px-0 text-center sm:px-8">
        <span
          className={`mb-4 inline-flex items-center rounded-full border px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider sm:mb-6 sm:text-xs ${badgeClass}`}
        >
          {copy.badge}
        </span>

        {/* Big status code with Pill Bottle as "0" */}
        <div
          className="flex items-center justify-center gap-1 select-none sm:gap-3"
          aria-label={`Помилка ${normalized}`}
        >
          {digits.map((char, idx) =>
            char === "0" ? (
              <PillBottleZero
                key={`${char}-${idx}`}
                accent={accentHex}
                softFill={softFillHex}
                tintFill={tintFillHex}
                className="h-20 w-24 shrink-0 sm:h-40 sm:w-52 lg:h-48 lg:w-60"
              />
            ) : (
              <span
                key={`${char}-${idx}`}
                className={`font-display text-[4.5rem] font-extrabold leading-none tracking-[-0.04em] sm:text-[9.5rem] lg:text-[11.5rem] ${digitColorClass}`}
              >
                {char}
              </span>
            )
          )}
        </div>

        <h1 className="mt-4 max-w-xl text-xl font-medium tracking-[-0.025em] text-brand-navy sm:mt-6 sm:text-4xl">
          {title ?? copy.title}
        </h1>

        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-ink-body sm:mt-3 sm:text-base">
          {description ?? copy.description}
        </p>

        {copy.hint ? (
          <p className="mt-2 rounded-full border border-rose-200 bg-rose-50/70 px-4 py-1.5 text-xs font-medium text-rose-700 sm:text-sm">
            {copy.hint}
          </p>
        ) : null}

        {/* 404 quick search bar */}
        {normalized === "404" ? (
          <form
            onSubmit={handleSearch}
            className="mt-6 flex w-full max-w-md items-center gap-2 rounded-full border border-border-subtle bg-white p-1.5 shadow-xs focus-within:border-brand"
          >
            <Search className="ml-3 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Пошук послуги або напрямку..."
              className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-ink placeholder:text-ink-placeholder focus:outline-none"
              aria-label="Пошук по сайту"
            />
            <button
              type="submit"
              className="shrink-0 cursor-pointer rounded-full bg-brand px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-brand-hover sm:text-sm"
            >
              Знайти
            </button>
          </form>
        ) : null}

        <div className="mt-7 flex w-full max-w-xs flex-col items-stretch gap-2.5 sm:mt-8 sm:w-auto sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-3">
          {normalized === "401" ? (
            <PillLink href="/admin/login" variant="primary" size="lg" className="w-full sm:w-auto">
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Увійти в кабінет
            </PillLink>
          ) : null}

          {onRetry ? (
            <PillButton variant="primary" size="lg" onClick={onRetry} className="w-full sm:w-auto">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Спробувати ще раз
            </PillButton>
          ) : null}

          <PillLink
            href="/"
            variant={onRetry || normalized === "401" ? "outline" : "primary"}
            size="lg"
            className="w-full sm:w-auto"
          >
            Повернутися на головну
          </PillLink>

          <Link
            href="/contact"
            className="inline-flex w-full items-center justify-center rounded-full border border-border-subtle bg-white px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-brand hover:text-brand sm:w-auto"
          >
            Контакти клініки
          </Link>
        </div>

        {/* Helpful quick navigation for 404 */}
        {normalized === "404" ? (
          <nav
            aria-label="Швидка навігація"
            className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-ink-muted sm:text-sm"
          >
            <Link href="/services" className="hover:text-brand">
              Послуги
            </Link>
            <Link href="/doctors" className="hover:text-brand">
              Лікарі та напрямки
            </Link>
            <Link href="/about" className="hover:text-brand">
              Про нас
            </Link>
            <Link href="/blog" className="hover:text-brand">
              Блог
            </Link>
          </nav>
        ) : null}
      </div>
    </section>
  );
}
