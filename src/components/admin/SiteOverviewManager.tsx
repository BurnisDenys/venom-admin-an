"use client";

import Link from "next/link";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Database,
  Globe,
  Mail,
  Server,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type SystemHealthState = {
  db: { ok: boolean; mode: string };
  leadForm: { ok: boolean };
  smtp: { configured: boolean };
  storage: { ok: boolean; freeMb: number | null; totalMb: number | null };
};

export type SiteSeoCheck = {
  id: string;
  label: string;
  status: "done" | "recommendation" | "issue";
  href: string;
  detail: string;
};

export function SiteOverviewManager({
  seoChecks,
  canManageClinic,
}: {
  seoChecks: SiteSeoCheck[];
  canManageClinic: boolean;
}) {
  const [health, setHealth] = useState<SystemHealthState | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [smtpTestState, setSmtpTestState] = useState<{
    loading: boolean;
    ok?: boolean;
    text?: string;
  }>({ loading: false });

  useEffect(() => {
    const start = performance.now();
    fetch("/api/admin/system-health")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: SystemHealthState | null) => {
        setLatencyMs(Math.round(performance.now() - start));
        if (data) setHealth(data);
      })
      .catch(() => undefined);
  }, []);

  const handleTestSmtp = async () => {
    setSmtpTestState({ loading: true });
    try {
      const res = await fetch("/api/admin/system-health", { method: "POST" });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      setSmtpTestState({
        loading: false,
        ok: Boolean(data?.ok),
        text: data?.message || (res.ok ? "Лист надіслано." : "Помилка SMTP."),
      });
    } catch {
      setSmtpTestState({ loading: false, ok: false, text: "Не вдалося виконати перевірку SMTP." });
    }
  };

  const issues = seoChecks.filter((c) => c.status === "issue");
  const recommendations = seoChecks.filter((c) => c.status === "recommendation");
  const done = seoChecks.filter((c) => c.status === "done");
  const seoScore = seoChecks.length > 0 ? Math.round((done.length / seoChecks.length) * 100) : 100;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
            Сайт і база даних
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-ink sm:text-3xl">Огляд сайту</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Пошукова оптимізація (SEO), продуктивність, стан бази даних та доступність ресурсу.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e7ec] bg-white px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-brand hover:text-brand"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            Відкрити сайт
          </Link>
          {canManageClinic ? (
            <Link
              href="/admin/clinic"
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-brand"
            >
              Налаштування SEO
            </Link>
          ) : null}
        </div>
      </div>

      {/* SEO Overview Card (Wix Website Overview style) */}
      <div className="rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">
              Пошукова оптимізація сайту (SEO)
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Виправте поточні проблеми та дотримуйтеся рекомендацій, щоб покращити видимість клініки в Google.
            </p>
          </div>
          <Link
            href="/admin/clinic"
            className="text-xs font-medium text-brand hover:underline"
          >
            Перейти в налаштування SEO →
          </Link>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-12">
          {/* Score Ring */}
          <div className="flex items-center gap-5 rounded-2xl border border-[#e4e7ec] bg-[#f9fafb] p-5 lg:col-span-4">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
              <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  stroke="#e4e7ec"
                  strokeWidth="6"
                />
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  stroke={seoScore >= 80 ? "#12b76a" : seoScore >= 50 ? "#f79009" : "#e11d48"}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={`${(seoScore / 100) * 213.6} 213.6`}
                />
              </svg>
              <span className="absolute text-base font-bold text-ink">{seoScore}%</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Готовність SEO</p>
              <p className="mt-1 text-xs text-ink-muted">
                Виконано {done.length} з {seoChecks.length} перевірок
              </p>
            </div>
          </div>

          {/* 3 Summary counters */}
          <div className="grid gap-3 sm:grid-cols-3 lg:col-span-8">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e4e7ec] bg-white p-5 text-center">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-base font-bold text-rose-600">
                {issues.length}
              </span>
              <p className="mt-2.5 text-sm font-medium text-ink">Проблеми</p>
              <p className="mt-0.5 text-xs text-ink-muted">Потребують уваги</p>
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e4e7ec] bg-white p-5 text-center">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-base font-bold text-amber-700">
                {recommendations.length}
              </span>
              <p className="mt-2.5 text-sm font-medium text-ink">Рекомендації</p>
              <p className="mt-0.5 text-xs text-ink-muted">Для кращого росту</p>
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e4e7ec] bg-white p-5 text-center">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-base font-bold text-emerald-700">
                {done.length}
              </span>
              <p className="mt-2.5 text-sm font-medium text-ink">Виконані завдання</p>
              <p className="mt-0.5 text-xs text-ink-muted">Працюють коректно</p>
            </div>
          </div>
        </div>

        {/* Checklist */}
        <div className="mt-5 divide-y divide-[#f2f4f7] rounded-2xl border border-[#e4e7ec]">
          {seoChecks.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="flex items-center justify-between gap-4 px-4 py-3 text-sm transition-colors hover:bg-[#f9fafb]"
            >
              <div className="flex items-center gap-3">
                {item.status === "done" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : item.status === "recommendation" ? (
                  <Sparkles className="h-4 w-4 shrink-0 text-amber-500" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                )}
                <div>
                  <p className="font-medium text-ink">{item.label}</p>
                  <p className="text-xs text-ink-muted">{item.detail}</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted" />
            </Link>
          ))}
        </div>
      </div>

      {/* Productivity & DB */}
      <div className="rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-ink">Продуктивність сайту та БД</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Відстежуйте швидкість відповіді, стан бази даних та поштового шлюзу.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#e4e7ec] bg-[#f9fafb] p-4">
            <div>
              <p className="text-sm font-semibold text-ink">Відповідь API та БД</p>
              <p className="mt-1 text-xs text-ink-muted">
                Режим: {health?.db.mode === "postgres" ? "PostgreSQL" : "Локальне сховище"}
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <Database className="h-3.5 w-3.5" />
                {health?.db.ok ? "Підключено" : "Перевіряється..."}
              </p>
            </div>
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-emerald-500/30 bg-white text-xs font-bold text-emerald-700">
              {latencyMs !== null ? `${latencyMs} мс` : "—"}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#e4e7ec] bg-[#f9fafb] p-4">
            <div>
              <p className="text-sm font-semibold text-ink">Стан сховища</p>
              <p className="mt-1 text-xs text-ink-muted">
                Доступний простір для завантажених фото та даних.
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <Activity className="h-3.5 w-3.5" />
                Сховище:{" "}
                {health?.storage.freeMb !== null && health?.storage.freeMb !== undefined
                  ? `${health.storage.freeMb} MB вільно`
                  : "OK"}
              </p>
            </div>
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-emerald-500/30 bg-white text-xs font-bold text-emerald-700">
              100%
            </div>
          </div>
        </div>

        {/* SMTP & System controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4e7ec] px-4 py-3">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "inline-flex h-9 w-9 items-center justify-center rounded-xl",
                health?.smtp.configured
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              )}
            >
              <Mail className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-ink">
                SMTP пошта: {health?.smtp.configured ? "Налаштовано" : "Не налаштовано"}
              </p>
              <p className="text-xs text-ink-muted">
                Використовується для сповіщень про заявки та автовідповідей пацієнтам.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTestSmtp}
            disabled={smtpTestState.loading}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e4e7ec] bg-white px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
          >
            <Server className="h-3.5 w-3.5" />
            {smtpTestState.loading ? "Перевірка..." : "Тест SMTP"}
          </button>
        </div>
        {smtpTestState.text ? (
          <p
            className={cn(
              "mt-2 text-xs font-medium",
              smtpTestState.ok ? "text-emerald-700" : "text-rose-600"
            )}
          >
            {smtpTestState.text}
          </p>
        ) : null}
      </div>
    </div>
  );
}
