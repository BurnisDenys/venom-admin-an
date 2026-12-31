"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LogIn, RefreshCw, Search } from "lucide-react";
import { PillButton, PillLink } from "@/components/ui/PillButton";

export type SupportedErrorCode =
  | "400"
  | "401"
  | "403"
  | "404"
  | "405"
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
  "405": {
    badge: "HTTP 405 · Метод не дозволено",
    title: "Метод запиту не підтримується.",
    description:
      "Ця дія або спосіб звернення до сторінки недоступний. Поверніться на головну або скористайтеся навігацією.",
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
  const uid = accent.replace("#", "");
  const isRose = accent.toLowerCase() === "#e11d48";
  const darkAccent = isRose ? "#9f1239" : "#0537a8";
  const midAccent = isRose ? "#be123c" : "#084fd1";
  const innerDeep = isRose ? "#4c0519" : "#041642";
  const innerMid = isRose ? "#881337" : "#0a2a6e";

  return (
    <svg
      viewBox="0 0 240 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        {/* Ground shadow */}
        <radialGradient id={`shadow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#05163f" stopOpacity="0.22" />
          <stop offset="65%" stopColor="#05163f" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#05163f" stopOpacity="0" />
        </radialGradient>

        {/* Cylindrical bottle body */}
        <linearGradient id={`body-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="22%" stopColor={tintFill} />
          <stop offset="72%" stopColor={softFill} />
          <stop offset="100%" stopColor={accent} stopOpacity="0.32" />
        </linearGradient>

        {/* Bottle label */}
        <linearGradient id={`label-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>

        {/* Bold "0" rim gradient */}
        <linearGradient id={`rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={accent} />
          <stop offset="55%" stopColor={midAccent} />
          <stop offset="100%" stopColor={darkAccent} />
        </linearGradient>

        {/* Deep interior cavity so "0" pops clearly */}
        <radialGradient id={`cavity-${uid}`} cx="42%" cy="45%" r="60%">
          <stop offset="0%" stopColor={innerMid} />
          <stop offset="70%" stopColor={innerDeep} />
          <stop offset="100%" stopColor="#020b24" />
        </radialGradient>

        {/* Cap shading */}
        <linearGradient id={`cap-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor={softFill} />
          <stop offset="100%" stopColor={accent} stopOpacity="0.28" />
        </linearGradient>

        {/* Capsule accent half */}
        <linearGradient id={`pill-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={accent} />
          <stop offset="100%" stopColor={darkAccent} />
        </linearGradient>
      </defs>

      {/* Soft ambient ground shadows */}
      <ellipse cx="142" cy="158" rx="76" ry="13" fill={`url(#shadow-${uid})`} />
      <ellipse cx="48" cy="162" rx="42" ry="9" fill={`url(#shadow-${uid})`} />
      <ellipse cx="100" cy="173" rx="22" ry="5" fill={`url(#shadow-${uid})`} />

      {/* Bottle body lying back-right in 3D perspective */}
      <path
        d="M112 24 H184 C208 24 224 52 224 88 C224 124 208 152 184 152 H112 Z"
        fill={`url(#body-${uid})`}
        stroke={darkAccent}
        strokeWidth="2.5"
      />
      {/* Top glossy specular highlight on bottle */}
      <path
        d="M134 33 H186 C198 33 206 42 210 52 H134 Z"
        fill="#ffffff"
        fillOpacity="0.72"
      />
      {/* Pharmacy label wrapped on bottle */}
      <path
        d="M148 38 H196 C206 50 211 68 211 88 C211 108 206 126 196 138 H148 C156 122 160 105 160 88 C160 71 156 54 148 38 Z"
        fill={`url(#label-${uid})`}
        stroke={accent}
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />
      {/* Subtle medical cross & label lines */}
      <path d="M174 62 V74 M168 68 H180" stroke={accent} strokeWidth="2.6" strokeLinecap="round" opacity="0.75" />
      <line x1="167" y1="86" x2="195" y2="86" stroke={accent} strokeOpacity="0.35" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="169" y1="95" x2="192" y2="95" stroke={accent} strokeOpacity="0.22" strokeWidth="2" strokeLinecap="round" />
      <line x1="166" y1="104" x2="188" y2="104" stroke={accent} strokeOpacity="0.22" strokeWidth="2" strokeLinecap="round" />

      {/* BOLD "0" OPENING: Deep cavity + thick sculpted rim matching the "4"s */}
      <ellipse
        cx="112"
        cy="88"
        rx="44"
        ry="64"
        fill={`url(#rim-${uid})`}
      />
      {/* Inner beveled highlight on the 0 rim */}
      <ellipse
        cx="112"
        cy="88"
        rx="40"
        ry="59.5"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.28"
        strokeWidth="2"
      />
      {/* Dark inner hollow of the "0" */}
      <ellipse
        cx="112"
        cy="88"
        rx="26"
        ry="43"
        fill={`url(#cavity-${uid})`}
      />
      {/* Subtle inner thread ring inside bottle mouth */}
      <path
        d="M94 56 C88 66 86 77 86 88 C86 100 89 112 95 121"
        stroke="#ffffff"
        strokeOpacity="0.16"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Realistic Pills inside the "0" cavity */}
      <g transform="translate(97 65) rotate(-26)">
        <rect x="0" y="0" width="32" height="14" rx="7" fill="#ffffff" stroke={darkAccent} strokeWidth="1.4" />
        <path d="M16 0 H25 A7 7 0 0 1 25 14 H16 Z" fill={`url(#pill-${uid})`} />
        <line x1="6" y1="4" x2="13" y2="4" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      <g transform="translate(94 94) rotate(14)">
        <rect x="0" y="0" width="30" height="13" rx="6.5" fill="#ffffff" stroke={darkAccent} strokeWidth="1.4" />
        <path d="M0 6.5 A6.5 6.5 0 0 1 6.5 0 H15 V13 H6.5 A6.5 6.5 0 0 1 0 6.5 Z" fill={`url(#pill-${uid})`} />
      </g>

      {/* Realistic ribbed cap lying on the left */}
      <g transform="translate(10 120)">
        <rect x="4" y="24" width="70" height="7" rx="3.5" fill={softFill} stroke={darkAccent} strokeWidth="1.8" />
        <rect x="0" y="0" width="78" height="25" rx="6" fill={`url(#cap-${uid})`} stroke={darkAccent} strokeWidth="2" />
        <line x1="6" y1="4" x2="72" y2="4" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        {[10, 18, 26, 34, 42, 50, 58, 66].map((x) => (
          <line key={x} x1={x} y1="6" x2={x} y2="21" stroke={accent} strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
        ))}
      </g>

      {/* Spilled realistic capsules & scored tablet */}
      {/* Capsule spilling over the bottom-left rim */}
      <g transform="translate(76 122) rotate(-32)">
        <ellipse cx="16" cy="14" rx="14" ry="3.5" fill="#05163f" fillOpacity="0.16" />
        <rect x="0" y="0" width="34" height="14" rx="7" fill="#ffffff" stroke={darkAccent} strokeWidth="1.6" />
        <path d="M17 0 H27 A7 7 0 0 1 27 14 H17 Z" fill={`url(#pill-${uid})`} />
        <line x1="6" y1="4" x2="14" y2="4" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="19" y1="4" x2="26" y2="4" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round" />
      </g>

      {/* Capsule in foreground left */}
      <g transform="translate(36 155) rotate(-8)">
        <ellipse cx="18" cy="15.5" rx="16" ry="3.5" fill="#05163f" fillOpacity="0.14" />
        <rect x="0" y="0" width="36" height="15" rx="7.5" fill="#ffffff" stroke={darkAccent} strokeWidth="1.6" />
        <path d="M18 0 H28.5 A7.5 7.5 0 0 1 28.5 15 H18 Z" fill={`url(#pill-${uid})`} />
        <line x1="6" y1="4.5" x2="15" y2="4.5" stroke="#e2e8f0" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="20" y1="4.5" x2="28" y2="4.5" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.6" strokeLinecap="round" />
      </g>

      {/* Round scored tablet in foreground center */}
      <g transform="translate(92 154)">
        <ellipse cx="12" cy="21" rx="11" ry="3.5" fill="#05163f" fillOpacity="0.14" />
        <circle cx="12" cy="11" r="10.5" fill="#ffffff" stroke={darkAccent} strokeWidth="1.6" />
        <circle cx="12" cy="11" r="8" fill={tintFill} />
        <line x1="6.5" y1="11" x2="17.5" y2="11" stroke={accent} strokeOpacity="0.55" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M6.5 6.5 A7 7 0 0 1 16 5.5" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
      </g>

      {/* Capsule in foreground right */}
      <g transform="translate(132 158) rotate(14)">
        <ellipse cx="17" cy="15" rx="15" ry="3" fill="#05163f" fillOpacity="0.14" />
        <rect x="0" y="0" width="34" height="14" rx="7" fill="#ffffff" stroke={darkAccent} strokeWidth="1.6" />
        <path d="M0 7 A7 7 0 0 1 7 0 H17 V14 H7 A7 7 0 0 1 0 7 Z" fill={`url(#pill-${uid})`} />
        <line x1="6" y1="4" x2="14" y2="4" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round" />
      </g>

      {/* Small tablet on far right */}
      <g transform="translate(182 146)">
        <circle cx="8" cy="8" r="7.5" fill="#ffffff" stroke={darkAccent} strokeWidth="1.5" />
        <circle cx="8" cy="8" r="5.5" fill={softFill} />
        <line x1="4.5" y1="8" x2="11.5" y2="8" stroke={accent} strokeOpacity="0.5" strokeWidth="1.5" strokeLinecap="round" />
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
          className={`animate-hero-up mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-display text-xs font-semibold tracking-[0.02em] shadow-2xs sm:mb-6 sm:text-[0.8125rem] ${badgeClass}`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${is5xx ? "bg-rose-500" : "bg-brand"}`}
            aria-hidden="true"
          />
          {copy.badge}
        </span>

        {/* Big status code with Pill Bottle as "0" */}
        <div
          className="animate-hero-up-delay-1 flex items-center justify-center gap-1 select-none sm:gap-3"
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

        <h1 className="animate-hero-up-delay-2 mt-4 max-w-xl text-2xl font-normal tracking-[-0.03em] text-brand-navy sm:mt-6 sm:text-4xl">
          {title ?? copy.title}
        </h1>

        <p className="animate-hero-up-delay-2 mt-2.5 max-w-md text-sm leading-relaxed text-ink-body sm:mt-3 sm:text-base">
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

        <div className="animate-hero-up-delay-3 mt-7 flex w-full max-w-xs flex-col items-stretch gap-2.5 sm:mt-8 sm:w-auto sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-3">
          {normalized === "401" ? (
            <PillLink href="/admin/login" variant="primary" size="lg" dot={false} className="w-full sm:w-auto">
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Увійти в кабінет
            </PillLink>
          ) : null}

          {onRetry ? (
            <PillButton variant="primary" size="lg" dot={false} onClick={onRetry} className="w-full sm:w-auto">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Спробувати ще раз
            </PillButton>
          ) : null}

          <PillLink
            href="/"
            variant={onRetry || normalized === "401" ? "outline" : "primary"}
            size="lg"
            dot={false}
            className="w-full sm:w-auto"
          >
            Повернутися на головну
          </PillLink>
        </div>
      </div>
    </section>
  );
}
