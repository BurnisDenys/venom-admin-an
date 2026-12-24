import nodemailer from "nodemailer";
import type { ClinicInfo, Lead, LeadSource } from "@/lib/types";

const SOURCE_LABELS: Record<LeadSource, string> = {
  booking_page: "Сторінка запису",
  home_form: "Форма на головній",
  contact_page: "Сторінка контактів",
  floating_drawer: "Швидкий віджет",
  manual_admin: "Додано адміністратором",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

function createTransporter() {
  const host = process.env.SMTP_HOST!.trim();
  const port = Number(process.env.SMTP_PORT || "465");
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE === "true"
    : port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER!.trim(),
      pass: process.env.SMTP_PASS!.trim(),
    },
  });
}

function getFromAddress(): string {
  const custom = process.env.SMTP_FROM?.trim();
  if (custom) return custom;
  const user = process.env.SMTP_USER?.trim() || "noreply@venomclinic.com";
  return `"Медичний центр VenOM" <${user}>`;
}

function formatSmtpError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  if (/535|BadCredentials|Username and Password not accepted|EAUTH/i.test(raw)) {
    return "Помилка авторизації Gmail SMTP (535): перевірте SMTP_USER та використовуйте Пароль додатка (App Password) Google у SMTP_PASS в .env.local (звичайний пароль від пошти Google не приймається).";
  }
  if (/ECONNREFUSED|ETIMEDOUT|ENOTFOUND/i.test(raw)) {
    return "Не вдалося підключитися до SMTP-сервера. Перевірте SMTP_HOST та SMTP_PORT у .env.local.";
  }
  return raw || "Помилка відправки SMTP";
}

export async function sendLeadNotificationEmail(
  lead: Lead,
  clinic: ClinicInfo
): Promise<{ sent: boolean; reason?: string }> {
  if (!isSmtpConfigured()) {
    return { sent: false, reason: "SMTP не налаштовано в .env.local" };
  }

  const recipient =
    clinic.notifyEmail?.trim() ||
    process.env.LEADS_NOTIFY_EMAIL?.trim() ||
    clinic.email;

  if (!recipient) {
    return { sent: false, reason: "Не вказано email отримувача сповіщень" };
  }

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const adminUrl = `${siteUrl}/admin/leads`;
  const sourceLabel = SOURCE_LABELS[lead.source] ?? lead.source;

  const rows: Array<[string, string]> = [
    ["Пацієнт", lead.fullName],
    ["Телефон", lead.phone],
    ...(lead.email ? [["Email", lead.email] as [string, string]] : []),
    ...(lead.serviceName ? [["Послуга", lead.serviceName] as [string, string]] : []),
    ...(lead.doctorName ? [["Лікар", lead.doctorName] as [string, string]] : []),
    ...(lead.preferredDate ? [["Бажана дата", lead.preferredDate] as [string, string]] : []),
    ...(lead.subject ? [["Тема", lead.subject] as [string, string]] : []),
    ...(lead.message ? [["Повідомлення", lead.message] as [string, string]] : []),
    ["Джерело", sourceLabel],
  ];

  const textBody = [
    `Нова заявка на сайті ${clinic.name}`,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    `Відкрити в адмін-панелі: ${adminUrl}`,
  ].join("\n");

  const htmlRows = rows
    .map(
      ([k, v]) => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e4e7ec;color:#475467;font-size:13px;font-weight:600;width:150px;vertical-align:top;">${escapeHtml(k)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e4e7ec;color:#101828;font-size:14px;">${
            k === "Телефон"
              ? `<a href="tel:${escapeHtml(v.replace(/[^\d+]/g, ""))}" style="color:#1d63ed;text-decoration:none;font-weight:600;">${escapeHtml(v)}</a>`
              : escapeHtml(v)
          }</td>
        </tr>`
    )
    .join("");

  const htmlBody = `
    <div style="font-family:Inter,Arial,sans-serif;background:#f9fafb;padding:24px;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e4e7ec;border-radius:16px;overflow:hidden;">
        <div style="background:#0f172a;color:#ffffff;padding:20px 24px;">
          <p style="margin:0;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#93c5fd;">VenOM Адмін</p>
          <h1 style="margin:6px 0 0;font-size:18px;font-weight:600;">Нова заявка: ${escapeHtml(lead.fullName)}</h1>
        </div>
        <div style="padding:20px 24px;">
          <table style="width:100%;border-collapse:collapse;">
            ${htmlRows}
          </table>
          <div style="margin-top:20px;text-align:center;">
            <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#1d63ed;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 22px;border-radius:999px;">
              Переглянути в адмін-панелі
            </a>
          </div>
        </div>
      </div>
    </div>
  `;

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: getFromAddress(),
      to: recipient,
      replyTo: lead.email || undefined,
      subject: `Нова заявка (${sourceLabel}): ${lead.fullName} — ${lead.phone}`,
      text: textBody,
      html: htmlBody,
    });

    // Optional confirmation email to patient if they left an email
    if (lead.email) {
      await transporter
        .sendMail({
          from: getFromAddress(),
          to: lead.email,
          subject: `Вашу заявку до ${clinic.shortName} отримано`,
          text: `Вітаємо, ${lead.fullName}!\n\nДякуємо за звернення до ${clinic.name}. Наш адміністратор зв'яжеться з вами найближчим часом за номером ${lead.phone}.\n\nТелефон клініки: ${clinic.phone}\nАдреса: ${clinic.address}`,
        })
        .catch(() => undefined);
    }

    return { sent: true };
  } catch (err) {
    console.error("Failed to send lead notification email:", err);
    return {
      sent: false,
      reason: formatSmtpError(err),
    };
  }
}

export async function sendTestNotificationEmail(
  toEmail: string,
  clinic: ClinicInfo
): Promise<{ sent: boolean; reason?: string }> {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      reason: "SMTP не налаштовано. Додайте SMTP_HOST, SMTP_USER та SMTP_PASS у .env.local.",
    };
  }
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: getFromAddress(),
      to: toEmail,
      subject: `Тестовий лист — ${clinic.name}`,
      text: `Це тестове повідомлення з адмін-панелі ${clinic.name}. Сповіщення про нові заявки на пошту налаштовані коректно!`,
    });
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      reason: formatSmtpError(err),
    };
  }
}
