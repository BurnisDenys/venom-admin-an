import Link from "next/link";
import { Facebook, Globe, Instagram, MapPin, Phone } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { FooterSubscribeForm } from "@/components/forms/FooterSubscribeForm";
import { CLINIC_INFO } from "@/lib/clinic-seed-data";
import { CLINIC_UK } from "@/lib/home-uk";
import type { ClinicInfo } from "@/lib/types";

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
  const displayHours =
    clinic.workingHours && clinic.workingHours.length > 0
      ? clinic.workingHours
          .slice(0, 2)
          .map((w) => `${w.days.split(" ")[0]} ${w.hours}`)
          .join(" · ")
      : isUk
        ? "Пн–Пт 09:00–17:30 · Сб 09:00–14:00"
        : "Mon–Fri 09:00–17:30 · Sat 09:00–14:00";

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
            <a
              href={clinic.messengers?.instagram || clinic.sourceWebsite}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/[0.04] text-white/85 transition-colors hover:border-white/50 hover:bg-white/15 hover:text-white"
            >
              <Instagram className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={clinic.messengers?.facebook || clinic.messengers?.telegram || clinic.sourceWebsite}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/[0.04] text-white/85 transition-colors hover:border-white/50 hover:bg-white/15 hover:text-white"
            >
              <Facebook className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={clinic.phoneHref}
              aria-label={isUk ? "Зателефонувати" : "Call clinic"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/[0.04] text-white/85 transition-colors hover:border-white/50 hover:bg-white/15 hover:text-white"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={clinic.messengers?.googleMapsUrl || CLINIC_UK.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={isUk ? "Google Карти" : "Google Maps"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/[0.04] text-white/85 transition-colors hover:border-white/50 hover:bg-white/15 hover:text-white"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={CLINIC_INFO.sourceWebsite}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={isUk ? "Офіційний сайт" : "Website"}
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/[0.04] text-white/85 transition-colors hover:border-white/50 hover:bg-white/15 hover:text-white sm:inline-flex"
            >
              <Globe className="h-4 w-4" aria-hidden="true" />
            </a>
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
