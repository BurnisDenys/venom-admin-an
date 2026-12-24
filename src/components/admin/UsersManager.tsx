"use client";

import {
  Building2,
  History,
  KeyRound,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { PillButton } from "@/components/ui/PillButton";
import { showAdminToast } from "@/lib/admin-toast";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/rbac";
import type { AdminRole, AdminUser, AuditLogEntry, ClinicInfo } from "@/lib/types";
import { cn, formatShortDate } from "@/lib/utils";

const ROLES: AdminRole[] = ["super_admin", "content_manager", "analyst", "reception"];

const ACTION_LABELS: Record<string, string> = {
  login: "Вхід в систему",
  login_2fa: "Вхід із 2FA",
  login_failed: "Невдала спроба входу",
  "2fa_failed": "Невірний код 2FA",
  "2fa_enabled": "Увімкнено 2FA",
  "2fa_disabled": "Вимкнено 2FA",
  logout: "Вихід",
  user_create: "Створено користувача",
  user_update: "Оновлено користувача",
  user_delete: "Видалено користувача",
  lead_update: "Оновлено заявку",
  lead_delete: "Видалено заявку",
  service_create: "Додано послугу",
  service_update: "Оновлено послугу",
  service_delete: "Видалено послугу",
  certificate_add: "Додано сертифікат",
  certificate_delete: "Видалено сертифікат",
  clinic_update: "Оновлено налаштування клініки",
};

export function UsersManager({
  currentUserId,
  postgresConnected,
  initialUsers,
  initialLogs,
  initialClinic,
  smtpConfigured = false,
}: {
  currentUserId: string;
  postgresConnected: boolean;
  initialUsers: AdminUser[];
  initialLogs: AuditLogEntry[];
  initialClinic: ClinicInfo;
  smtpConfigured?: boolean;
}) {
  const [tab, setTab] = useState<"users" | "audit" | "clinic">("users");
  const [users, setUsers] = useState<AdminUser[]>(initialUsers);
  const [logs, setLogs] = useState<AuditLogEntry[]>(initialLogs);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Create user modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<AdminRole>("reception");
  const [savingUser, setSavingUser] = useState(false);

  // Clinic settings form
  const [clinicName, setClinicName] = useState(initialClinic.name);
  const [clinicPhone, setClinicPhone] = useState(initialClinic.phone);
  const [clinicEmail, setClinicEmail] = useState(initialClinic.email);
  const [clinicNotifyEmail, setClinicNotifyEmail] = useState(initialClinic.notifyEmail || initialClinic.email);
  const [clinicAddress, setClinicAddress] = useState(initialClinic.address);
  const [savingClinic, setSavingClinic] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);

  const refreshUsers = async () => {
    const res = await fetch("/api/admin/users");
    if (res.ok) {
      const data = (await res.json()) as { users: AdminUser[] };
      setUsers(data.users);
    }
  };

  const refreshLogs = async () => {
    const res = await fetch("/api/admin/audit?limit=100");
    if (res.ok) {
      const data = (await res.json()) as { logs: AuditLogEntry[] };
      setLogs(data.logs);
    }
  };

  const handleCreateUser = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingUser(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: newEmail.trim(),
          fullName: newName.trim(),
          password: newPassword,
          role: newRole,
        }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Не вдалося створити користувача.");

      setCreateOpen(false);
      setNewEmail("");
      setNewName("");
      setNewPassword("");
      await Promise.all([refreshUsers(), refreshLogs()]);
      showAdminToast("Користувача створено");
      setFeedback({ type: "ok", text: "Користувача створено." });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка створення.",
      });
    } finally {
      setSavingUser(false);
    }
  };

  const handleUpdateUser = async (
    userId: string,
    payload: { role?: AdminRole; active?: boolean; reset2fa?: boolean }
  ) => {
    setFeedback(null);
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    if (!res.ok) {
      setFeedback({ type: "err", text: data?.error || "Не вдалося оновити користувача." });
      return;
    }
    await Promise.all([refreshUsers(), refreshLogs()]);
    setFeedback({ type: "ok", text: "Зміни користувача збережено." });
  };

  const handleDeleteUser = async (user: AdminUser) => {
    if (!window.confirm(`Видалити користувача ${user.email}?`)) return;
    const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    if (!res.ok) {
      setFeedback({ type: "err", text: data?.error || "Не вдалося видалити користувача." });
      return;
    }
    await Promise.all([refreshUsers(), refreshLogs()]);
    setFeedback({ type: "ok", text: `Користувача ${user.email} видалено.` });
  };

  const handleSaveClinic = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingClinic(true);
    setFeedback(null);
    try {
      const phoneHref = `tel:${clinicPhone.replace(/[^\d+]/g, "")}`;
      const res = await fetch("/api/admin/clinic", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: clinicName.trim(),
          phone: clinicPhone.trim(),
          phoneHref,
          email: clinicEmail.trim(),
          notifyEmail: clinicNotifyEmail.trim(),
          address: clinicAddress.trim(),
        }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Не вдалося оновити налаштування.");
      await refreshLogs();
      setFeedback({ type: "ok", text: "Налаштування клініки оновлено на сайті." });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка збереження.",
      });
    } finally {
      setSavingClinic(false);
    }
  };

  const handleTestEmail = async () => {
    setTestingEmail(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/clinic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toEmail: clinicNotifyEmail.trim() }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; to?: string; error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Не вдалося надіслати тестовий лист.");
      setFeedback({ type: "ok", text: `Тестовий лист надіслано на ${data?.to ?? clinicNotifyEmail}!` });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка відправки.",
      });
    } finally {
      setTestingEmail(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Користувачі, ролі та безпека
          </h1>
          <p className="text-sm text-ink-muted">
            Керування правами доступу команди, журналом дій (Audit Log) та реквізитами клініки.
          </p>
        </div>

        {tab === "users" ? (
          <PillButton variant="primary" size="md" dot={false} onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Додати користувача
          </PillButton>
        ) : null}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("users")}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold",
            tab === "users"
              ? "border-brand bg-brand text-white"
              : "border-[#e4e7ec] bg-white text-ink-secondary hover:text-ink"
          )}
        >
          <Users className="h-3.5 w-3.5" />
          Користувачі та ролі ({users.length})
        </button>

        <button
          type="button"
          onClick={() => {
            setTab("audit");
            refreshLogs();
          }}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold",
            tab === "audit"
              ? "border-brand bg-brand text-white"
              : "border-[#e4e7ec] bg-white text-ink-secondary hover:text-ink"
          )}
        >
          <History className="h-3.5 w-3.5" />
          Журнал дій ({logs.length})
        </button>

        <button
          type="button"
          onClick={() => setTab("clinic")}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold",
            tab === "clinic"
              ? "border-brand bg-brand text-white"
              : "border-[#e4e7ec] bg-white text-ink-secondary hover:text-ink"
          )}
        >
          <Building2 className="h-3.5 w-3.5" />
          Налаштування клініки
        </button>
      </div>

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

      {/* USERS TAB */}
      {tab === "users" ? (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ROLES.map((r) => (
              <div key={r} className="rounded-2xl border border-[#e4e7ec] bg-white p-4">
                <p className="text-xs font-semibold text-brand">{ROLE_LABELS[r]}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                  {ROLE_DESCRIPTIONS[r]}
                </p>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#e4e7ec] bg-white">
            {users.length === 0 ? (
              <p className="p-8 text-center text-sm text-ink-muted">
                Користувачів ще не додано (або PostgreSQL не підключено).
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#e4e7ec] bg-[#f9fafb] text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      <th className="px-4 py-3">Користувач</th>
                      <th className="px-4 py-3">Роль</th>
                      <th className="px-4 py-3">2FA</th>
                      <th className="px-4 py-3">Статус</th>
                      <th className="px-4 py-3">Останній вхід</th>
                      <th className="px-4 py-3 text-right">Дії</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e4e7ec]">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-ink">{u.fullName}</p>
                          <p className="text-xs text-ink-muted">{u.email}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            value={u.role}
                            disabled={u.id === currentUserId}
                            onChange={(e) =>
                              handleUpdateUser(u.id, { role: e.target.value as AdminRole })
                            }
                            className="h-9 rounded-xl border border-[#e4e7ec] bg-white px-2.5 text-xs font-medium outline-none focus:border-brand disabled:opacity-60"
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3.5">
                          {u.totpEnabled ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf3] px-2.5 py-0.5 text-xs font-semibold text-[#027a48]">
                              <ShieldCheck className="h-3 w-3" /> Увімк.
                            </span>
                          ) : (
                            <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs text-ink-muted">
                              Вимк.
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            disabled={u.id === currentUserId}
                            onClick={() => handleUpdateUser(u.id, { active: !u.active })}
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-xs font-semibold disabled:opacity-60",
                              u.active
                                ? "bg-success/10 text-success"
                                : "bg-danger/10 text-danger"
                            )}
                          >
                            {u.active ? "Активний" : "Заблокований"}
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-ink-muted">
                          {u.lastLoginAt ? formatShortDate(u.lastLoginAt) : "Ще не входив"}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            {u.totpEnabled ? (
                              <button
                                type="button"
                                title="Скинути 2FA"
                                onClick={() => handleUpdateUser(u.id, { reset2fa: true })}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink"
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                              </button>
                            ) : null}
                            {u.id !== currentUserId ? (
                              <button
                                type="button"
                                title="Видалити"
                                onClick={() => handleDeleteUser(u)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-danger hover:bg-danger/10"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* AUDIT LOG TAB */}
      {tab === "audit" ? (
        <div className="overflow-hidden rounded-2xl border border-[#e4e7ec] bg-white">
          {logs.length === 0 ? (
            <p className="p-8 text-center text-sm text-ink-muted">Записів у журналі ще немає.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e4e7ec] bg-[#f9fafb] font-semibold uppercase tracking-wide text-ink-muted">
                    <th className="px-4 py-3">Час</th>
                    <th className="px-4 py-3">Користувач</th>
                    <th className="px-4 py-3">Дія</th>
                    <th className="px-4 py-3">Об&apos;єкт</th>
                    <th className="px-4 py-3">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e4e7ec]">
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-3 text-ink-muted">{formatShortDate(log.createdAt)}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink">{log.userEmail}</p>
                        <p className="text-[11px] text-ink-muted">{log.userRole}</p>
                      </td>
                      <td className="px-4 py-3 font-medium text-ink">
                        {ACTION_LABELS[log.action] ?? log.action}
                      </td>
                      <td className="px-4 py-3 text-ink-muted">
                        {log.entityType}
                        {log.entityId ? ` (${log.entityId})` : ""}
                      </td>
                      <td className="px-4 py-3 font-mono text-ink-muted">
                        {log.ipAddress || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {/* CLINIC SETTINGS TAB */}
      {tab === "clinic" ? (
        <form
          onSubmit={handleSaveClinic}
          className="max-w-2xl space-y-4 rounded-2xl border border-[#e4e7ec] bg-white p-6"
        >
          <h2 className="text-base font-semibold text-ink">Контактні дані клініки на сайті</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Назва клініки</label>
            <input
              type="text"
              required
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3.5 text-sm outline-none focus:border-brand"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Телефон</label>
              <input
                type="text"
                required
                value={clinicPhone}
                onChange={(e) => setClinicPhone(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3.5 text-sm outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Email</label>
              <input
                type="email"
                required
                value={clinicEmail}
                onChange={(e) => setClinicEmail(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3.5 text-sm outline-none focus:border-brand"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Адреса</label>
            <input
              type="text"
              required
              value={clinicAddress}
              onChange={(e) => setClinicAddress(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3.5 text-sm outline-none focus:border-brand"
            />
          </div>
          <div className="rounded-xl border border-[#e4e7ec] bg-[#f9fafb] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-ink">
                Email для сповіщень про нові заявки
              </label>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                  smtpConfigured
                    ? "bg-[#ecfdf3] text-[#027a48]"
                    : "bg-warning/15 text-[#b54708]"
                )}
              >
                {smtpConfigured ? "SMTP підключено" : "SMTP не налаштовано"}
              </span>
            </div>
            <input
              type="email"
              value={clinicNotifyEmail}
              onChange={(e) => setClinicNotifyEmail(e.target.value)}
              placeholder="reception@venomclinic.com"
              className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3.5 text-sm outline-none focus:border-brand"
            />
            <p className="text-[11px] text-ink-muted">
              Сюди надходитимуть листи з даними пацієнтів при кожній новій заявці з сайту.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <PillButton type="submit" variant="primary" size="md" dot={false} disabled={savingClinic}>
              {savingClinic ? "Збереження..." : "Зберегти налаштування"}
            </PillButton>
            <button
              type="button"
              disabled={testingEmail || !smtpConfigured}
              onClick={handleTestEmail}
              className="h-10 rounded-full border border-[#e4e7ec] px-4 text-xs font-semibold text-ink hover:bg-surface-muted disabled:opacity-50"
            >
              {testingEmail ? "Надсилання..." : "Надіслати тестовий лист"}
            </button>
          </div>
        </form>
      ) : null}

      {/* Create User Modal */}
      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-ink">Новий користувач адмінки</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-ink-muted hover:bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">ПІБ</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Олена Коваль"
                  className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Email</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="reception@venomclinic.com"
                  className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Роль</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as AdminRole)}
                  className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-brand"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Пароль (мін. 8 символів)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <PillButton
                  variant="outline"
                  size="md"
                  dot={false}
                  onClick={() => setCreateOpen(false)}
                >
                  Скасувати
                </PillButton>
                <PillButton type="submit" variant="primary" size="md" dot={false} disabled={savingUser}>
                  {savingUser ? "Створення..." : "Створити"}
                </PillButton>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
