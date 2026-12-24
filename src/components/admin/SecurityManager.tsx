"use client";

import {
  Check,
  Copy,
  Download,
  KeyRound,
  Monitor,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useState } from "react";
import { PillButton } from "@/components/ui/PillButton";
import type { AdminSessionInfo } from "@/lib/admin-users";
import { cn, formatShortDate } from "@/lib/utils";

export function SecurityManager({
  email,
  postgresConnected,
  initialEnabled,
  initialRecoveryRemaining,
  initialQrDataUrl,
  initialSecret,
  initialSessions,
  currentSessionId,
}: {
  email: string;
  postgresConnected: boolean;
  initialEnabled: boolean;
  initialRecoveryRemaining: number;
  initialQrDataUrl: string | null;
  initialSecret: string | null;
  initialSessions: AdminSessionInfo[];
  currentSessionId: string | null;
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [recoveryRemaining, setRecoveryRemaining] = useState(initialRecoveryRemaining);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(initialQrDataUrl);
  const [secret, setSecret] = useState<string | null>(initialSecret);
  const [sessions, setSessions] = useState<AdminSessionInfo[]>(initialSessions);

  const [code, setCode] = useState("");
  const [regenCode, setRegenCode] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [newRecoveryCodes, setNewRecoveryCodes] = useState<string[] | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const refreshState = async () => {
    const res = await fetch("/api/admin/auth/2fa");
    if (!res.ok) return;
    const data = (await res.json()) as {
      enabled: boolean;
      recoveryCodesRemaining: number;
      sessions: AdminSessionInfo[];
      qrDataUrl?: string;
      secret?: string;
    };
    setEnabled(data.enabled);
    setRecoveryRemaining(data.recoveryCodesRemaining ?? 0);
    setSessions(data.sessions ?? []);
    setQrDataUrl(data.qrDataUrl ?? null);
    setSecret(data.secret ?? null);
  };

  const handleCopySecret = async () => {
    if (!secret) return;
    await navigator.clipboard.writeText(secret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  const handleCopyCodes = async () => {
    if (!newRecoveryCodes) return;
    await navigator.clipboard.writeText(newRecoveryCodes.join("\n"));
    setCopiedCodes(true);
    setTimeout(() => setCopiedCodes(false), 2000);
  };

  const handleDownloadCodes = () => {
    if (!newRecoveryCodes) return;
    const content = [
      "VenOM Admin — Резервні коди відновлення 2FA",
      `Акаунт: ${email}`,
      `Дата: ${new Date().toISOString()}`,
      "",
      ...newRecoveryCodes,
      "",
      "Кожен код можна використати лише один раз.",
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `venom-2fa-recovery-codes.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleEnable2fa = async () => {
    if (!secret || code.length !== 6) return;
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/auth/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret, code }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        recoveryCodes?: string[];
        error?: string;
      };
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error || "Невірний код підтвердження." });
        return;
      }
      setCode("");
      setNewRecoveryCodes(data.recoveryCodes ?? null);
      await refreshState();
      setFeedback({
        type: "ok",
        text: "Двофакторну перевірку (2FA) увімкнено! Обов'язково збережіть резервні коди нижче.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateCodes = async () => {
    if (regenCode.length !== 6) return;
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/auth/2fa", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "regenerate_recovery_codes", code: regenCode }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        recoveryCodes?: string[];
        error?: string;
      };
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error || "Не вдалося оновити коди." });
        return;
      }
      setRegenCode("");
      setNewRecoveryCodes(data.recoveryCodes ?? null);
      await refreshState();
      setFeedback({
        type: "ok",
        text: "Згенеровано нові 8 резервних кодів. Старі коди більше не дійсні.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDisable2fa = async () => {
    if (disableCode.length !== 6) return;
    if (!window.confirm("Ви впевнені, що хочете вимкнути двофакторний захист (2FA)?")) return;
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/auth/2fa", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: disableCode }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error || "Невірний код." });
        return;
      }
      setDisableCode("");
      setNewRecoveryCodes(null);
      await refreshState();
      setFeedback({ type: "ok", text: "Двофакторну перевірку вимкнено." });
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeOthers = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/auth/2fa", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "revoke_other_sessions" }),
      });
      const data = (await res.json()) as { ok?: boolean; revoked?: number };
      if (res.ok) {
        await refreshState();
        setFeedback({
          type: "ok",
          text: `Завершено інших сесій: ${data.revoked ?? 0}.`,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Безпека та двофакторна перевірка (2FA)
        </h1>
        <p className="text-sm text-ink-muted">
          Налаштування додаткового захисту для акаунта <strong>{email}</strong>, резервні коди
          відновлення та активні сесії.
        </p>
      </div>

      {!postgresConnected ? (
        <div className="rounded-2xl border border-warning/40 bg-warning/10 p-5 text-sm leading-relaxed text-ink">
          <p className="flex items-center gap-2 font-semibold">
            <ShieldAlert className="h-5 w-5 text-warning" />
            Для збереження 2FA-секретів та сесій потрібна PostgreSQL
          </p>
          <p className="mt-1.5 text-xs text-ink-body">
            Підключіть локальну PostgreSQL (додайте <code>DATABASE_URL</code> у{" "}
            <code>.env.local</code> та виконайте <code>npm run db:migrate</code>), після чого тут
            одразу з&apos;явиться QR-код, резервні коди та список сесій.
          </p>
        </div>
      ) : null}

      {feedback ? (
        <div
          className={cn(
            "rounded-2xl px-4 py-3 text-sm font-medium",
            feedback.type === "ok"
              ? "border border-success/30 bg-success/10 text-ink"
              : "border border-danger/30 bg-danger/10 text-danger"
          )}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Status Card */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e4e7ec] bg-white p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <span
            className={cn(
              "inline-flex h-12 w-12 items-center justify-center rounded-2xl",
              enabled ? "bg-[#ecfdf3] text-[#027a48]" : "bg-warning/15 text-[#b54708]"
            )}
          >
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <p className="text-base font-semibold text-ink">
              Статус 2FA:{" "}
              <span className={enabled ? "text-[#027a48]" : "text-[#b54708]"}>
                {enabled ? "Увімкнено" : "Вимкнено"}
              </span>
            </p>
            <p className="text-xs text-ink-muted">
              {enabled
                ? `Захищено через TOTP-додаток · Залишилось резервних кодів: ${recoveryRemaining}`
                : "Рекомендуємо увімкнути 2FA для захисту даних пацієнтів та клініки."}
            </p>
          </div>
        </div>
      </div>

      {/* Recovery Codes Display (right after enable/regenerate) */}
      {newRecoveryCodes ? (
        <div className="rounded-2xl border-2 border-brand/30 bg-brand-soft/40 p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Ваші резервні коди відновлення
              </h2>
              <p className="text-xs text-ink-body">
                Збережіть їх у надійному місці! Кожен код можна використати один раз, якщо
                втратите доступ до телефону.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopyCodes}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e4e7ec] bg-white px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-surface-muted"
              >
                {copiedCodes ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCodes ? "Скопійовано" : "Скопіювати"}
              </button>
              <button
                type="button"
                onClick={handleDownloadCodes}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark"
              >
                <Download className="h-3.5 w-3.5" />
                Завантажити .txt
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {newRecoveryCodes.map((rc) => (
              <code
                key={rc}
                className="rounded-xl border border-[#e4e7ec] bg-white px-3 py-2 text-center font-mono text-sm font-semibold text-ink"
              >
                {rc}
              </code>
            ))}
          </div>
        </div>
      ) : null}

      {/* Setup / Management Section */}
      {postgresConnected && !enabled ? (
        <div className="grid gap-6 rounded-2xl border border-[#e4e7ec] bg-white p-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Smartphone className="h-4 w-4 text-brand" />
              <span>Крок 1. Відскануйте QR-код у додатку автентифікації</span>
            </div>
            <p className="text-xs leading-relaxed text-ink-body">
              Використовуйте <strong>Google Authenticator</strong>, <strong>Authy</strong>,{" "}
              <strong>Microsoft Authenticator</strong> або <strong>1Password</strong>. Якщо камера
              недоступна, введіть секретний ключ вручну.
            </p>

            {secret ? (
              <div className="flex items-center gap-2 rounded-xl border border-[#e4e7ec] bg-[#f9fafb] p-3">
                <code className="flex-1 select-all truncate font-mono text-xs text-ink">
                  {secret}
                </code>
                <button
                  type="button"
                  onClick={handleCopySecret}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#e4e7ec] bg-white px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                >
                  {copiedSecret ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedSecret ? "Скопійовано" : "Копіювати"}
                </button>
              </div>
            ) : null}

            <div className="pt-2">
              <p className="mb-2 text-sm font-semibold text-ink">
                Крок 2. Введіть 6-значний код із додатку
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="h-11 w-44 rounded-xl border border-[#e4e7ec] px-4 text-center font-mono text-lg tracking-[0.3em] outline-none focus:border-brand"
                />
                <PillButton
                  type="button"
                  variant="primary"
                  size="md"
                  dot={false}
                  disabled={loading || !secret || code.length !== 6}
                  onClick={handleEnable2fa}
                >
                  {loading ? "Перевірка..." : "Активувати 2FA"}
                </PillButton>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center rounded-2xl border border-[#e4e7ec] bg-[#f9fafb] p-6 lg:col-span-5">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt="QR-код для налаштування 2FA"
                className="h-48 w-48 rounded-xl bg-white p-2 shadow-sm"
              />
            ) : (
              <p className="text-xs text-ink-muted">QR-код недоступний</p>
            )}
          </div>
        </div>
      ) : null}

      {postgresConnected && enabled ? (
        <div className="grid gap-5 md:grid-cols-2">
          {/* Regenerate recovery codes */}
          <div className="space-y-3 rounded-2xl border border-[#e4e7ec] bg-white p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <RefreshCw className="h-4 w-4 text-brand" />
              <span>Оновити резервні коди</span>
            </div>
            <p className="text-xs text-ink-muted">
              Залишилось невикористаних кодів: <strong>{recoveryRemaining}</strong>. Для генерації
              нових 8 кодів введіть поточний 6-значний код із додатку.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={regenCode}
                onChange={(e) => setRegenCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className="h-10 w-36 rounded-xl border border-[#e4e7ec] px-3 text-center font-mono text-sm tracking-[0.25em] outline-none focus:border-brand"
              />
              <button
                type="button"
                disabled={loading || regenCode.length !== 6}
                onClick={handleRegenerateCodes}
                className="h-10 rounded-full border border-[#e4e7ec] px-4 text-xs font-semibold text-ink hover:bg-surface-muted disabled:opacity-50"
              >
                Згенерувати нові
              </button>
            </div>
          </div>

          {/* Disable 2FA */}
          <div className="space-y-3 rounded-2xl border border-[#e4e7ec] bg-white p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-danger">
              <KeyRound className="h-4 w-4" />
              <span>Вимкнути 2FA</span>
            </div>
            <p className="text-xs text-ink-muted">
              Щоб вимкнути двофакторну перевірку, підтвердіть дію поточним 6-значним кодом.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className="h-10 w-36 rounded-xl border border-[#e4e7ec] px-3 text-center font-mono text-sm tracking-[0.25em] outline-none focus:border-brand"
              />
              <button
                type="button"
                disabled={loading || disableCode.length !== 6}
                onClick={handleDisable2fa}
                className="h-10 rounded-full bg-danger px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                Вимкнути 2FA
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Active Sessions */}
      {postgresConnected ? (
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Monitor className="h-4 w-4 text-brand" />
              <h2 className="text-base font-semibold text-ink">
                Активні сесії ({sessions.length})
              </h2>
            </div>
            {sessions.length > 1 ? (
              <button
                type="button"
                disabled={loading}
                onClick={handleRevokeOthers}
                className="rounded-full border border-[#e4e7ec] px-3.5 py-1.5 text-xs font-semibold text-danger hover:bg-danger/10"
              >
                Завершити всі інші сесії
              </button>
            ) : null}
          </div>

          {sessions.length === 0 ? (
            <p className="mt-3 text-xs text-ink-muted">Активних сесій не знайдено.</p>
          ) : (
            <div className="mt-4 divide-y divide-[#e4e7ec]">
              {sessions.map((s) => (
                <div key={s.id} className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">
                      {s.userAgent || "Невідомий браузер"}
                      {s.id === currentSessionId ? (
                        <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                          Поточна сесія
                        </span>
                      ) : null}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      IP: {s.ipAddress || "—"} · Створено: {formatShortDate(s.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
