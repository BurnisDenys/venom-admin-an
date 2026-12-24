"use client";

import { useRouter } from "next/navigation";
import { AlertTriangle, Lock, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PillButton } from "@/components/ui/PillButton";

export function LoginForm({
  configured,
  configReason,
}: {
  configured: boolean;
  configReason?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (!challengeToken) {
        const response = await fetch("/api/admin/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        const data = (await response.json().catch(() => null)) as {
          error?: string;
          requires2fa?: boolean;
          challengeToken?: string;
          redirectTo?: string;
        } | null;

        if (!response.ok) {
          throw new Error(data?.error || "Не вдалося увійти.");
        }

        if (data?.requires2fa && data.challengeToken) {
          setChallengeToken(data.challengeToken);
          return;
        }

        router.push(data?.redirectTo || "/admin");
        router.refresh();
      } else {
        const response = await fetch("/api/admin/auth/verify-2fa", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ challengeToken, code: totpCode }),
        });

        const data = (await response.json().catch(() => null)) as {
          error?: string;
          redirectTo?: string;
        } | null;

        if (!response.ok) {
          throw new Error(data?.error || "Невірний код підтвердження.");
        }

        router.push(data?.redirectTo || "/admin");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Помилка входу.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-3xl border border-[#e4e7ec] bg-white p-7 shadow-[var(--shadow-card)] sm:p-8">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          {challengeToken ? (
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Lock className="h-5 w-5" aria-hidden="true" />
          )}
        </span>
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">
            {challengeToken ? "Двофакторна перевірка" : "Вхід до VenOM Адмін"}
          </h1>
          <p className="text-xs text-ink-muted">
            {challengeToken
              ? "Введіть 6-значний код із додатку автентифікації"
              : "Захищений портал керування клінікою"}
          </p>
        </div>
      </div>

      {!configured ? (
        <div className="mt-5 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-xs leading-relaxed text-ink">
          <p className="flex items-center gap-1.5 font-semibold text-ink">
            <AlertTriangle className="h-4 w-4 text-warning" aria-hidden="true" />
            Потрібне налаштування середовища
          </p>
          <p className="mt-1 text-ink-body">
            {configReason} Налаштуйте змінні в <code>.env.local</code>.
          </p>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {!challengeToken ? (
          <>
            <div>
              <label htmlFor="admin-email" className="mb-1.5 block text-xs font-semibold text-ink">
                Електронна пошта
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@venomclinic.com"
                className="h-11 w-full rounded-xl border border-[#e4e7ec] bg-white px-3.5 text-sm text-ink outline-none focus:border-brand"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-semibold text-ink"
              >
                Пароль
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="h-11 w-full rounded-xl border border-[#e4e7ec] bg-white px-3.5 text-sm text-ink outline-none focus:border-brand"
              />
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <label htmlFor="admin-2fa" className="mb-1.5 block text-xs font-semibold text-ink">
              {useRecovery
                ? "Резервний код відновлення (XXXX-XXXX)"
                : "Код підтвердження (6 цифр)"}
            </label>
            <input
              id="admin-2fa"
              type="text"
              inputMode={useRecovery ? "text" : "numeric"}
              required
              maxLength={useRecovery ? 9 : 6}
              autoFocus
              value={totpCode}
              onChange={(e) =>
                setTotpCode(
                  useRecovery
                    ? e.target.value.toUpperCase()
                    : e.target.value.replace(/\D/g, "")
                )
              }
              placeholder={useRecovery ? "ABCD-EFGH" : "000000"}
              className="h-12 w-full rounded-xl border border-[#e4e7ec] bg-white px-4 text-center font-mono text-xl tracking-[0.25em] text-ink outline-none focus:border-brand"
            />
            <button
              type="button"
              onClick={() => {
                setUseRecovery((prev) => !prev);
                setTotpCode("");
                setError(null);
              }}
              className="text-xs font-medium text-brand hover:underline"
            >
              {useRecovery
                ? "← Ввести 6-значний код із додатку"
                : "Немає доступу до додатку? Використати резервний код"}
            </button>
          </div>
        )}

        {error ? (
          <p className="rounded-xl bg-danger/10 px-3 py-2 text-xs font-medium text-danger">
            {error}
          </p>
        ) : null}

        <PillButton
          type="submit"
          disabled={
            loading ||
            !configured ||
            (Boolean(challengeToken) &&
              (useRecovery ? totpCode.trim().length < 8 : totpCode.length !== 6))
          }
          className="w-full"
        >
          {loading
            ? "Перевірка..."
            : challengeToken
              ? "Підтвердити та увійти"
              : "Увійти"}
        </PillButton>

        {challengeToken ? (
          <button
            type="button"
            onClick={() => {
              setChallengeToken(null);
              setTotpCode("");
              setError(null);
            }}
            className="w-full text-center text-xs font-medium text-ink-muted hover:text-ink"
          >
            ← Повернутися до введення пароля
          </button>
        ) : null}
      </form>
    </div>
  );
}
