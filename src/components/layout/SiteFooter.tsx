import Link from "next/link";
import { Facebook, Instagram, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { FooterSubscribeForm } from "@/components/forms/FooterSubscribeForm";
import { CLINIC_INFO } from "@/lib/clinic-seed-data";
import { CLINIC_UK } from "@/lib/home-uk";
import type { ClinicInfo } from "@/lib/types";

function formatDaysUk(rawDays: string): string {
  const normalized = rawDays.trim().toLowerCase();
  if (
    (normalized.includes("monday") && normalized.includes("friday")) ||
    (normalized.includes("mon") && normalized.includes("fri"))
  ) {
    return "Пн–Пт";
  }
  if (normalized.includes("saturday") || normalized === "sat") return "Сб";
  if (normalized.includes("sunday") || normalized === "sun") return "Нд";
  if (normalized.includes("monday") || normalized === "mon") return "Пн";
  if (normalized.includes("tuesday") || normalized === "tue") return "Вт";
  if (normalized.includes("wednesday") || normalized === "wed") return "Ср";
  if (normalized.includes("thursday") || normalized === "thu") return "Чт";
  if (normalized.includes("friday") || normalized === "fri") return "Пт";
  return rawDays.trim();
}

function formatHoursUk(rawHours: string): string {
  const trimmed = rawHours.trim();
  if (/^closed$/i.test(trimmed)) return "вихідний";
  return trimmed.replace(/\s*[–—-]\s*/g, "–");
}

function formatWorkingHoursLine(
  workingHours: ClinicInfo["workingHours"] | undefined,
  isUk: boolean
): string {
  if (!workingHours || workingHours.length === 0) {
    return isUk
      ? "Пн–Пт 09:00–17:30 · Сб 09:00–14:00"
      : "Mon–Fri 09:00–17:30 · Sat 09:00–14:00";
  }

  const openRows = workingHours.filter(
    (w) => !/^(closed|вихідний)$/i.test(w.hours.trim())
  );
  const rows = openRows.length > 0 ? openRows : workingHours;

  return rows
    .map((w) => {
      const days = isUk ? formatDaysUk(w.days) : w.days.trim();
      const hours = isUk ? formatHoursUk(w.hours) : w.hours.trim().replace(/\s*[–—-]\s*/g, "–");
      return `${days} ${hours}`;
    })
    .join(" · ");
}

function buildViberHref(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^(viber:|https?:)/i.test(trimmed)) return trimmed;
  const digits = trimmed.replace(/[^\d+]/g, "");
  return `viber://chat?number=${encodeURIComponent(digits)}`;
}

export function SiteFooter({
  locale = "uk",
  clinic = CLINIC_INFO,
}: {
  locale?: "en" | "uk";
  clinic?: ClinicInfo;
}) {
  const isUk = locale === "uk";
  const currentYear = new Date().getFullYear();
  const displayAddress =
    clinic.address === CLINIC_INFO.address && isUk ? CLINIC_UK.address : clinic.address;
  const displayHours = formatWorkingHoursLine(clinic.workingHours, isUk);

  const instagramUrl = clinic.messengers?.instagram?.trim() || "";
  const facebookUrl = clinic.messengers?.facebook?.trim() || "";
  const telegramUrl = clinic.messengers?.telegram?.trim() || "";
  const viberHref = buildViberHref(clinic.messengers?.viber || "");
  const phoneHref = clinic.phone?.trim() ? clinic.phoneHref || `tel:${clinic.phone.replace(/[^\d+]/g, "")}` : "";
  const googleMapsUrl = clinic.messengers?.googleMapsUrl?.trim() || "";

  const footerLinks = [
    instagramUrl
      ? { key: "instagram", href: instagramUrl, label: "Instagram", external: true, Icon: Instagram }
      : null,
    facebookUrl
      ? { key: "facebook", href: facebookUrl, label: "Facebook", external: true, Icon: Facebook }
      : null,
    telegramUrl
      ? { key: "telegram", href: telegramUrl, label: "Telegram", external: true, Icon: Send }
      : null,
    viberHref
      ? { key: "viber", href: viberHref, label: "Viber", external: true, Icon: MessageCircle }
      : null,
    phoneHref
      ? {
          key: "phone",
          href: phoneHref,
          label: isUk ? "Зателефонувати" : "Call clinic",
          external: false,
          Icon: Phone,
        }
      : null,
    googleMapsUrl
      ? {
          key: "maps",
          href: googleMapsUrl,
          label: isUk ? "Google Карти" : "Google Maps",
          external: true,
          Icon: MapPin,
        }
      : null,
  ].filter(Boolean) as Array<{
    key: string;
    href: string;
    label: string;
    external: boolean;
    Icon: typeof Instagram;
  }>;

  return (
    <footer
      className="relative overflow-hidden text-white"
      style={{
        background:
          "linear-gradient(180deg, #041335 0%, #061b4b 48%, #0a3aa8 84%, #0f4de0 100%)",
      }}
    >
      <div className="container-clinic relative z-10 pt-12 sm:pt-16 md:pt-24">
        {/* Top grid matching screenshot */}
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <Link href="/" className="group inline-flex items-center">
              <BrandLogo inverted />
            </Link>
            <h2 className="max-w-sm text-2xl font-normal leading-tight tracking-[-0.025em] text-white sm:text-[1.75rem]">
              {isUk
                ? "Точна діагностика. Впевнена турбота."
                : "Accurate Diagnostics. Confident Care."}
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-white/70">
              {isUk
                ? "Ми дбаємо про здоров'я серця та судин завдяки точній УЗД-діагностиці, сучасному обладнанню та людяному підходу."
                : `Vascular ultrasound, cardiology, and diagnostic imaging with immediate post-scan consultation in ${CLINIC_INFO.city}.`}
            </p>
            <div className="pt-2">
              <FooterSubscribeForm locale={locale} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7 lg:pl-8">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.11em] text-white/55">
                {isUk ? "Навігація" : "Explore"}
              </h3>
              <ul className="mt-5 space-y-3 text-sm text-white/85">
                <li>
                  <Link href="/" className="transition-colors hover:text-white">
                    {isUk ? "Головна" : "Home"}
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="transition-colors hover:text-white">
                    {isUk ? "Про нас" : "About Us"}
                  </Link>
                </li>
                <li>
                  <Link href="/doctors" className="transition-colors hover:text-white">
                    {isUk ? "Команда" : "Our Team"}
                  </Link>
                </li>
                <li>
                  <Link href="/services" className="transition-colors hover:text-white">
                    {isUk ? "Послуги" : "Services"}
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="transition-colors hover:text-white">
                    {isUk ? "Блог" : "Blog"}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.11em] text-white/55">
                {isUk ? "Пацієнтам" : "Patients"}
              </h3>
              <ul className="mt-5 space-y-3 text-sm text-white/85">
                <li>
                  <Link href="/contact" className="transition-colors hover:text-white">
                    {isUk ? "Записатися" : "Book Appointment"}
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="transition-colors hover:text-white">
                    {isUk ? "Контакти" : "Contact"}
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="transition-colors hover:text-white">
                    {isUk ? "Політика конфіденційності" : "Privacy Policy"}
                  </Link>
                </li>
                <li>
                  <Link href="/legal" className="transition-colors hover:text-white">
                    {isUk ? "Умови користування" : "Terms & Conditions"}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.11em] text-white/55">
                {isUk ? "Як нас знайти" : "Visit Us"}
              </h3>
              <ul className="mt-5 space-y-3 text-sm text-white/85">
                <li className="leading-relaxed">
                  {displayAddress}, {isUk ? CLINIC_UK.city : clinic.city},{" "}
                  {clinic.postalCode || CLINIC_UK.postalCode}
                </li>
                <li>
                  <a href={clinic.phoneHref} className="transition-colors hover:text-white">
                    {clinic.phone}
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${clinic.email}`}
                    className="break-all transition-colors hover:text-white"
                  >
                    {clinic.email}
                  </a>
                </li>
                <li className="text-white/70 leading-relaxed">{displayHours}</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Divider + Bottom bar with centered circular icons matching screenshot */}
        <div className="mt-12 grid items-center gap-6 border-t border-white/15 py-6 text-xs text-white/65 sm:mt-16 sm:grid-cols-3 sm:py-7">
          <p className="text-center sm:text-left">
            © {currentYear} {clinic.name}. {isUk ? "Усі права захищено." : "All rights reserved."}
          </p>

          <div className="flex items-center justify-center gap-3">
            {footerLinks.map(({ key, href, label, external, Icon }) => (
              <a
                key={key}
                href={href}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                aria-label={label}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/[0.04] text-white/85 transition-colors hover:border-white/50 hover:bg-white/15 hover:text-white active:scale-95"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </a>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 sm:justify-end">
            <Link href="/privacy-policy" className="transition-colors hover:text-white">
              {isUk ? "Політика конфіденційності" : "Privacy Policy"}
            </Link>
            <Link href="/legal" className="transition-colors hover:text-white">
              {isUk ? "Умови користування" : "Terms & Conditions"}
            </Link>
          </div>
        </div>
      </div>

      {/* Oversized cropped watermark stretching across the bottom edge like screenshot */}
      <div
        className="pointer-events-none select-none overflow-hidden px-4 text-center"
        aria-hidden="true"
      >
        <p className="-mb-[0.18em] text-[clamp(5.5rem,23vw,20rem)] font-bold uppercase leading-[0.82] tracking-[-0.03em] text-white/[0.11]">
          ВенОм
        </p>
      </div>
    </footer>
  );
}
