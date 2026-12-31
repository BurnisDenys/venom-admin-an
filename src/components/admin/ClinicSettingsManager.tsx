"use client";

import { AlertTriangle, Bot, CheckCircle2, Download, Mail, Save, Send } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { PillButton } from "@/components/ui/PillButton";
import { FaqListEditor } from "@/components/admin/FaqListEditor";
import { showAdminToast } from "@/lib/admin-toast";
import { validateEmailInput, validatePhoneInput } from "@/lib/form-validation";
import { HOME_FAQS_UK } from "@/lib/home-uk";
import type { AutoReplySettings, ClinicInfo, FaqItem, Lead, WorkingHour } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ClinicSettingsManager({
  initialClinic,
  smtpConfigured,
}: {
  initialClinic: ClinicInfo;
  smtpConfigured: boolean;
}) {
  const [name, setName] = useState(initialClinic.name);
  const [shortName, setShortName] = useState(initialClinic.shortName);
  const [address, setAddress] = useState(initialClinic.address);
  const [phone, setPhone] = useState(initialClinic.phone);
  const [email, setEmail] = useState(initialClinic.email);
  const [notifyEmail, setNotifyEmail] = useState(initialClinic.notifyEmail ?? "");
  const [workingHours, setWorkingHours] = useState<WorkingHour[]>(
    initialClinic.workingHours?.length
      ? initialClinic.workingHours
      : [
          { days: "Понеділок – П'ятниця", hours: "09:00 – 17:30" },
          { days: "Субота", hours: "09:00 – 14:00" },
          { days: "Неділя", hours: "Зачинено" },
        ]
  );
  const [telegram, setTelegram] = useState(initialClinic.messengers?.telegram ?? "");
  const [viber, setViber] = useState(initialClinic.messengers?.viber ?? "");
  const [instagram, setInstagram] = useState(initialClinic.messengers?.instagram ?? "");
  const [facebook, setFacebook] = useState(initialClinic.messengers?.facebook ?? "");
  const [googleMapsUrl, setGoogleMapsUrl] = useState(initialClinic.messengers?.googleMapsUrl ?? "");
  const [scheduleNotice, setScheduleNotice] = useState(initialClinic.scheduleNotice ?? "");
  const [seoTitle, setSeoTitle] = useState(initialClinic.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(initialClinic.seoDescription ?? "");
  const [seoKeywords, setSeoKeywords] = useState(initialClinic.seoKeywords ?? "");
  const [seoOgImage, setSeoOgImage] = useState(initialClinic.seoOgImage ?? "");
  const [seoCanonicalBase, setSeoCanonicalBase] = useState(initialClinic.seoCanonicalBase ?? "");
  const [seoRobotsIndex, setSeoRobotsIndex] = useState(initialClinic.seoRobotsIndex !== false);
  const [homeFaqs, setHomeFaqs] = useState<FaqItem[]>(
    initialClinic.homeFaqs && initialClinic.homeFaqs.length > 0
      ? initialClinic.homeFaqs
      : HOME_FAQS_UK
  );

  const [saving, setSaving] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [smtpFeedback, setSmtpFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [autoReply, setAutoReply] = useState<AutoReplySettings>({
    enabled: true,
    subject: "Дякуємо за звернення до медичного центру VenOM",
    message:
      "Вітаємо! Ми отримали вашу заявку. Адміністратор медичного центру VenOM зв'яжеться з вами найближчим часом.",
    sendEmail: true,
  });
  const [savingAutoReply, setSavingAutoReply] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);

  useEffect(() => {
    fetch("/api/admin/auto-reply")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { settings?: AutoReplySettings } | null) => {
        if (data?.settings) setAutoReply(data.settings);
      })
      .catch(() => undefined);
  }, []);

  const handleSaveAutoReply = async () => {
    setSavingAutoReply(true);
    try {
      const res = await fetch("/api/admin/auto-reply", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(autoReply),
      });
      const data = (await res.json().catch(() => null)) as {
        settings?: AutoReplySettings;
        error?: string;
      } | null;
      if (!res.ok || !data?.settings) {
        throw new Error(data?.error || "Не вдалося зберегти автовідповідь.");
      }
      setAutoReply(data.settings);
      showAdminToast("Автовідповідь збережено");
    } catch (err) {
      showAdminToast(err instanceof Error ? err.message : "Помилка збереження", "err");
    } finally {
      setSavingAutoReply(false);
    }
  };

  const handleExportLeadsCsv = async () => {
    setExportingCsv(true);
    try {
      const res = await fetch("/api/admin/leads", { cache: "no-store" });
      if (!res.ok) throw new Error("Не вдалося завантажити заявки.");
      const data = (await res.json()) as { leads?: Lead[] };
      const list = data.leads ?? [];
      const headers = ["Дата", "Пацієнт", "Телефон", "Email", "Джерело", "Послуга", "Лікар", "Статус", "Коментар"];
      const rows = list.map((lead) =>
        [
          lead.createdAt,
          lead.fullName,
          lead.phone,
          lead.email ?? "",
          lead.source,
          lead.serviceName || lead.subject || "",
          lead.doctorName ?? "",
          lead.status,
          lead.message ?? "",
        ]
          .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
          .join(",")
      );
      const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `venom-leads-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      showAdminToast("Заявки експортовано у CSV");
    } catch (err) {
      showAdminToast(err instanceof Error ? err.message : "Помилка експорту", "err");
    } finally {
      setExportingCsv(false);
    }
  };

  const phoneError = phone.trim() ? validatePhoneInput(phone, "uk") : "Введіть телефон клініки.";
  const emailError = validateEmailInput(email, { required: true, locale: "uk" });
  const notifyEmailError = validateEmailInput(notifyEmail, { required: false, locale: "uk" });

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);

    if (phoneError || emailError || notifyEmailError) {
      setFeedback({
        type: "err",
        text: phoneError || emailError || notifyEmailError || "Перевірте коректність полів.",
      });
      return;
    }

    setSaving(true);
    try {
      const cleanHref = `tel:${phone.replace(/[^\d+]/g, "")}`;
      const res = await fetch("/api/admin/clinic", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          shortName: shortName.trim(),
          address: address.trim(),
          phone: phone.trim(),
          phoneHref: cleanHref,
          email: email.trim(),
          notifyEmail: notifyEmail.trim(),
          workingHours,
          messengers: {
            telegram: telegram.trim(),
            viber: viber.trim(),
            instagram: instagram.trim(),
            facebook: facebook.trim(),
            googleMapsUrl: googleMapsUrl.trim(),
          },
          scheduleNotice: scheduleNotice.trim(),
          seoTitle: seoTitle.trim(),
          seoDescription: seoDescription.trim(),
          seoKeywords: seoKeywords.trim(),
          seoOgImage: seoOgImage.trim(),
          seoCanonicalBase: seoCanonicalBase.trim(),
          seoRobotsIndex,
          homeFaqs: homeFaqs
            .map((item) => ({
              question: item.question.trim(),
              answer: item.answer.trim(),
            }))
            .filter((item) => item.question.length >= 2 && item.answer.length >= 2),
        }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Не вдалося зберегти налаштування.");

      showAdminToast("Налаштування клініки збережено");
      setFeedback({
        type: "ok",
        text: "Налаштування клініки збережено та застосовано на сайті.",
      });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка збереження.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async () => {
    setSmtpFeedback(null);
    const target = notifyEmail.trim() || email.trim();
    const targetErr = validateEmailInput(target, { required: true, locale: "uk" });
    if (targetErr) {
      setSmtpFeedback({ type: "err", text: targetErr });
      return;
    }

    setTestingSmtp(true);
    try {
      const res = await fetch("/api/admin/clinic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toEmail: target }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        to?: string;
        error?: string;
      } | null;
      if (!res.ok || !data?.ok) {
        setSmtpFeedback({
          type: "err",
          text: data?.error || "Не вдалося надіслати тестовий лист.",
        });
        return;
      }
      setSmtpFeedback({
        type: "ok",
        text: `Тестовий лист успішно надіслано на ${data.to}.`,
      });
    } catch {
      setSmtpFeedback({ type: "err", text: "Помилка мережі при перевірці SMTP." });
    } finally {
      setTestingSmtp(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Налаштування клініки та SEO
        </h1>
        <p className="text-sm text-ink-muted">
          Контакти, графік роботи, сповіщення на пошту та мета-дані, які одразу оновлюються на сайті.
        </p>
      </div>

      {feedback ? (
        <div
          className={cn(
            "flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium",
            feedback.type === "ok"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-danger/10 text-danger"
          )}
          role="alert"
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      <form onSubmit={handleSave} className="space-y-6" noValidate>
        {/* Main contacts */}
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink">Контактна інформація</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Назва центру</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3.5 text-sm outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Коротка назва</label>
              <input
                type="text"
                required
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3.5 text-sm outline-none focus:border-brand"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-ink">Адреса</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3.5 text-sm outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Телефон</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                aria-invalid={Boolean(phoneError)}
                className={cn(
                  "h-10 w-full rounded-xl border px-3.5 text-sm outline-none transition-colors",
                  phoneError
                    ? "border-danger ring-2 ring-danger/20 focus:border-danger"
                    : "border-[#e4e7ec] focus:border-brand"
                )}
              />
              {phoneError ? (
                <p className="mt-1 text-xs font-medium text-danger">{phoneError}</p>
              ) : null}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Публічний Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(emailError)}
                className={cn(
                  "h-10 w-full rounded-xl border px-3.5 text-sm outline-none transition-colors",
                  emailError
                    ? "border-danger ring-2 ring-danger/20 focus:border-danger"
                    : "border-[#e4e7ec] focus:border-brand"
                )}
              />
              {emailError ? (
                <p className="mt-1 text-xs font-medium text-danger">{emailError}</p>
              ) : null}
            </div>
          </div>
        </div>

        {/* Notifications & SMTP */}
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-ink">Сповіщення про нові заявки (Email / SMTP)</h2>
              <p className="text-xs text-ink-muted">
                Вкажіть пошту, на яку надходитимуть нові заявки. Авторизація SMTP використовує{" "}
                <code>SMTP_USER</code> та <code>SMTP_PASS</code> з <code>.env.local</code>.
              </p>
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                smtpConfigured ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
              )}
            >
              <Mail className="h-3.5 w-3.5" />
              {smtpConfigured ? "SMTP налаштовано" : "SMTP не налаштовано"}
            </span>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-semibold text-ink">
                Email отримувача сповіщень
              </label>
              <input
                type="email"
                value={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.value)}
                placeholder="admin@venomclinic.com"
                aria-invalid={Boolean(notifyEmailError)}
                className={cn(
                  "h-10 w-full rounded-xl border px-3.5 text-sm outline-none transition-colors",
                  notifyEmailError
                    ? "border-danger ring-2 ring-danger/20 focus:border-danger"
                    : "border-[#e4e7ec] focus:border-brand"
                )}
              />
              {notifyEmailError ? (
                <p className="mt-1 text-xs font-medium text-danger">{notifyEmailError}</p>
              ) : null}
            </div>
            <div className="sm:pt-6">
              <PillButton
                type="button"
                variant="outline"
                size="md"
                dot={false}
                disabled={testingSmtp}
                onClick={handleTestEmail}
              >
                <Send className="h-3.5 w-3.5" />
                {testingSmtp ? "Надсилаємо..." : "Надіслати тест"}
              </PillButton>
            </div>
          </div>

          {smtpFeedback ? (
            <div
              className={cn(
                "rounded-xl px-3.5 py-2.5 text-xs leading-relaxed",
                smtpFeedback.type === "ok"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-danger/10 text-danger"
              )}
              role="alert"
            >
              {smtpFeedback.text}
            </div>
          ) : null}
        </div>

        {/* Working hours & Banner */}
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink">Графік роботи та оголошення</h2>
          <div className="space-y-3">
            {workingHours.map((row, idx) => (
              <div key={idx} className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={row.days}
                  onChange={(e) => {
                    const next = [...workingHours];
                    next[idx] = { ...row, days: e.target.value };
                    setWorkingHours(next);
                  }}
                  placeholder="Дні"
                  className="h-10 rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
                />
                <input
                  type="text"
                  value={row.hours}
                  onChange={(e) => {
                    const next = [...workingHours];
                    next[idx] = { ...row, hours: e.target.value };
                    setWorkingHours(next);
                  }}
                  placeholder="Години (напр. 09:00 – 17:30)"
                  className="h-10 rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
                />
                <input
                  type="text"
                  value={row.note ?? ""}
                  onChange={(e) => {
                    const next = [...workingHours];
                    next[idx] = { ...row, note: e.target.value || undefined };
                    setWorkingHours(next);
                  }}
                  placeholder="Примітка (необов'язково)"
                  className="h-10 rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              Банер / повідомлення про зміни графіка{" "}
              <span className="font-normal text-ink-muted">(необов&apos;язково)</span>
            </label>
            <input
              type="text"
              value={scheduleNotice}
              onChange={(e) => setScheduleNotice(e.target.value)}
              placeholder="Напр.: У святкові дні працюємо за скороченим графіком 09:00 – 14:00"
              className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3.5 text-sm outline-none focus:border-brand"
            />
          </div>
        </div>

        {/* Social Links & Messengers */}
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-ink">Соцмережі, месенджери та Google Карти</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Ці посилання використовуються у підвалі сайту, на сторінці контактів та у відгуках.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Instagram (URL)</label>
              <input
                type="url"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="https://instagram.com/..."
                className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Facebook (URL)</label>
              <input
                type="url"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
                placeholder="https://facebook.com/..."
                className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Google Карти (URL)</label>
              <input
                type="url"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                placeholder="https://maps.google.com/..."
                className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Telegram (URL)</label>
              <input
                type="url"
                value={telegram}
                onChange={(e) => setTelegram(e.target.value)}
                placeholder="https://t.me/..."
                className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Viber (URL)</label>
              <input
                type="text"
                value={viber}
                onChange={(e) => setViber(e.target.value)}
                placeholder="viber://chat?number=..."
                className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
              />
            </div>
          </div>

        </div>

        {/* SEO & Search Indexing Card */}
        <div className="space-y-4 rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e4e7ec] pb-4">
            <div>
              <h2 className="text-base font-semibold text-ink">SEO та індексація в пошуку</h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Мета-теги, Open Graph для соцмереж, канонічний домен та керування індексацією Google.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-[#e4e7ec] px-3 py-1 font-medium text-ink-muted transition-colors hover:border-brand hover:text-brand"
              >
                sitemap.xml
              </a>
              <a
                href="/robots.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-[#e4e7ec] px-3 py-1 font-medium text-ink-muted transition-colors hover:border-brand hover:text-brand"
              >
                robots.txt
              </a>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-ink">SEO Title (Головний заголовок)</label>
                <span className="text-[11px] text-ink-muted">{seoTitle.trim().length} / 65 рекомендовано</span>
              </div>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="Медичний центр VenOM | УЗД судин, кардіологія та діагностика у Дрогобичі"
                className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3.5 text-sm outline-none focus:border-brand"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-ink">SEO Description (Мета-опис)</label>
                <span className="text-[11px] text-ink-muted">{seoDescription.trim().length} / 160 рекомендовано</span>
              </div>
              <textarea
                rows={3}
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="Медичний центр ВенОм у Дрогобичі: УЗД судин, флебологія, ехокардіографія, ЕКГ, холтерівське моніторування..."
                className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm outline-none focus:border-brand"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-ink">
                Ключові слова (через кому)
              </label>
              <input
                type="text"
                value={seoKeywords}
                onChange={(e) => setSeoKeywords(e.target.value)}
                placeholder="УЗД судин Дрогобич, флеболог, кардіолог, ехокардіографія, VenOM"
                className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3.5 text-sm outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Канонічний URL сайту
              </label>
              <input
                type="url"
                value={seoCanonicalBase}
                onChange={(e) => setSeoCanonicalBase(e.target.value)}
                placeholder="https://venom-clinic.com.ua"
                className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3.5 text-sm outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Open Graph зображення (URL)
              </label>
              <input
                type="text"
                value={seoOgImage}
                onChange={(e) => setSeoOgImage(e.target.value)}
                placeholder="/images/hero-ultrasound.jpg"
                className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3.5 text-sm outline-none focus:border-brand"
              />
            </div>

            <div className="sm:col-span-2 flex items-center justify-between gap-4 rounded-2xl border border-[#e4e7ec] bg-[#f8fafc] px-4 py-3">
              <div>
                <p className="text-sm font-medium text-ink">Індексація в пошукових системах</p>
                <p className="text-xs text-ink-muted">
                  Коли увімкнено, Google та інші пошукові системи індексують сторінки сайту (index, follow).
                </p>
              </div>
              <label className="relative inline-flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  checked={seoRobotsIndex}
                  onChange={(e) => setSeoRobotsIndex(e.target.checked)}
                  className="peer sr-only"
                />
                <div className="h-6 w-11 rounded-full bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-brand peer-checked:after:translate-x-5" />
              </label>
            </div>
          </div>
        </div>

        {/* Часті запитання (FAQ головної сторінки) */}
        <div className="rounded-3xl border border-[#e4e7ec] bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-ink">Часті запитання (FAQ на головній)</h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Питання та відповіді, які відображаються у темному блоці FAQ на головній сторінці.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setHomeFaqs(HOME_FAQS_UK)}
              className="cursor-pointer rounded-full border border-[#e4e7ec] bg-[#f8fafc] px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-brand hover:text-brand"
            >
              Скинути до стандартних
            </button>
          </div>
          <FaqListEditor
            items={homeFaqs}
            onChange={setHomeFaqs}
            title="Список питань і відповідей"
            addLabel="Додати питання"
          />
        </div>

        {/* Автовідповідь та експорт заявок */}
        <div className="rounded-3xl border border-[#e4e7ec] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
                <Bot className="h-5 w-5 text-brand" aria-hidden="true" />
                <span>Автовідповідь та експорт заявок</span>
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Налаштуйте автоматичну відповідь пацієнтам та завантажте базу заявок у форматі CSV.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportLeadsCsv}
              disabled={exportingCsv}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#e4e7ec] bg-[#f8fafc] px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{exportingCsv ? "Завантаження..." : "Завантажити заявки (CSV)"}</span>
            </button>
          </div>

          <div className="mt-4 space-y-4">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#e4e7ec] bg-[#f8fafc] px-4 py-3 text-sm font-medium text-ink">
              <span>Увімкнути автовідповідь після звернення</span>
              <input
                type="checkbox"
                checked={autoReply.enabled}
                onChange={(e) =>
                  setAutoReply((prev) => ({ ...prev, enabled: e.target.checked }))
                }
                className="h-4 w-4 accent-brand"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-ink">Тема листа</label>
                <input
                  type="text"
                  value={autoReply.subject}
                  onChange={(e) =>
                    setAutoReply((prev) => ({ ...prev, subject: e.target.value }))
                  }
                  className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3.5 text-sm outline-none focus:border-brand"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Текст автовідповіді
                </label>
                <textarea
                  rows={3}
                  value={autoReply.message}
                  onChange={(e) =>
                    setAutoReply((prev) => ({ ...prev, message: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm outline-none focus:border-brand"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
                <input
                  type="checkbox"
                  checked={autoReply.sendEmail}
                  onChange={(e) =>
                    setAutoReply((prev) => ({ ...prev, sendEmail: e.target.checked }))
                  }
                  className="h-4 w-4 accent-brand"
                />
                <span>Надсилати на Email пацієнта, якщо вказано</span>
              </label>

              <button
                type="button"
                onClick={handleSaveAutoReply}
                disabled={savingAutoReply}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand/30 bg-brand-soft px-4 py-2 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-white disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{savingAutoReply ? "Збереження..." : "Зберегти автовідповідь"}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <PillButton type="submit" variant="primary" size="lg" dot={false} disabled={saving}>
            <Save className="h-4 w-4 shrink-0" />
            <span>{saving ? "Збереження..." : "Зберегти всі налаштування"}</span>
          </PillButton>
        </div>
      </form>
    </div>
  );
}
