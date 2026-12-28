import type { Metadata } from "next";
import { Clock, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { ContactForm } from "@/components/forms/ContactForm";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { getRepository } from "@/lib/db";
import { resolveSiteMedia } from "@/lib/site-media";
import { CLINIC_UK, localizeServiceUk } from "@/lib/home-uk";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Контакти",
  description:
    "Контакти медичного центру ВенОм у Дрогобичі: вул. Івана Франка, 1, телефон +38 067 804 94 95, графік роботи та форма звернення.",
};

export default async function ContactPage() {
  const repo = getRepository();
  const [clinic, { services }, doctors] = await Promise.all([
    repo.getClinic(),
    repo.getServices(),
    repo.listDoctors({ includeInactive: false }),
  ]);
  const localizedServices = services.filter((s) => s.active !== false).map(localizeServiceUk);
  const siteMedia = resolveSiteMedia(clinic.siteMedia);

  return (
    <PublicChrome locale="uk">
      {/* Slide 1: Full-bleed Photo Hero matching screenshot */}
      <section className="relative overflow-hidden bg-[#0a1a3a] text-white">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={siteMedia.contactHero}
            alt="Вхідна зона та рецепція медичного центру ВенОм"
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,22,48,0.16)_0%,rgba(12,22,48,0.38)_54%,rgba(7,18,46,0.86)_100%)]" />
        </div>

        <div className="container-clinic relative flex min-h-[380px] flex-col justify-end pb-9 pt-20 sm:min-h-[490px] sm:pb-16 sm:pt-24 lg:min-h-[560px] lg:pb-20">
          <div className="flex flex-col gap-4 sm:gap-6 md:flex-row md:items-end md:justify-between md:gap-10">
            <div className="max-w-2xl">
              <span className="animate-hero-up inline-flex items-center rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md sm:px-4 sm:text-sm">
                Контакти
              </span>
              <h1 className="animate-hero-up-delay-1 mt-4 text-[2.05rem] font-normal leading-[1.08] tracking-[-0.035em] sm:mt-5 sm:text-5xl lg:text-[4.15rem]">
                Ми поруч,
                <br />
                щоб допомогти.
              </h1>
            </div>

            <p className="animate-hero-up-delay-2 max-w-xs text-[0.95rem] leading-relaxed text-white/85 sm:text-base lg:max-w-sm">
              Маєте запитання або потребуєте допомоги із записом? Зверніться до нашої команди у
              Дрогобичі.
            </p>
          </div>
        </div>
      </section>

      {/* Slide 2: 4 Contact Info Cards matching screenshot */}
      <section className="bg-white pb-8 pt-10 sm:pb-10 sm:pt-14 md:pb-14 md:pt-20">
        <div className="container-clinic grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          <ScrollReveal delay={0} className="h-full">
          <div className="flex h-full flex-col rounded-[22px] border border-border-subtle/80 bg-white p-5 transition-shadow duration-200 hover:shadow-[var(--shadow-card)] sm:rounded-[24px] sm:p-7">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#edf4ff] text-brand sm:h-11 sm:w-11">
              <MapPin className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.09em] text-brand sm:mt-8">
              Адреса
            </p>
            <p className="mt-2 text-[0.95rem] font-medium leading-snug text-ink">
              {CLINIC_UK.address}, {CLINIC_UK.city}, {CLINIC_UK.postalCode}
            </p>
            <p className="mt-2 text-xs text-ink-muted">{CLINIC_UK.region}, Україна</p>
          </div>
          </ScrollReveal>

          <ScrollReveal delay={60} className="h-full">
          <div className="flex h-full flex-col rounded-[22px] border border-border-subtle/80 bg-white p-5 transition-shadow duration-200 hover:shadow-[var(--shadow-card)] sm:rounded-[24px] sm:p-7">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#edf4ff] text-brand sm:h-11 sm:w-11">
              <Phone className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.09em] text-brand sm:mt-8">
              Телефон
            </p>
            <a
              href={clinic.phoneHref}
              className="mt-2 block text-[0.95rem] font-medium leading-snug text-ink transition-colors hover:text-brand"
            >
              {clinic.phone}
            </a>
            <p className="mt-2 text-xs text-ink-muted">Пн–Пт 09:00–17:30 · Сб 09:00–14:00</p>
          </div>
          </ScrollReveal>

          <ScrollReveal delay={120} className="h-full">
          <div className="flex h-full flex-col rounded-[22px] border border-border-subtle/80 bg-white p-5 transition-shadow duration-200 hover:shadow-[var(--shadow-card)] sm:rounded-[24px] sm:p-7">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#edf4ff] text-brand sm:h-11 sm:w-11">
              <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.09em] text-brand sm:mt-8">
              Пошта
            </p>
            <a
              href={`mailto:${clinic.email}`}
              className="mt-2 block truncate text-[0.95rem] font-medium leading-snug text-ink transition-colors hover:text-brand"
            >
              {clinic.email}
            </a>
            <p className="mt-2 text-xs text-ink-muted">Відповідаємо впродовж робочого дня.</p>
          </div>
          </ScrollReveal>

          <ScrollReveal delay={180} className="h-full">
          <div className="flex h-full flex-col rounded-[22px] border border-border-subtle/80 bg-white p-5 transition-shadow duration-200 hover:shadow-[var(--shadow-card)] sm:rounded-[24px] sm:p-7">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#edf4ff] text-brand sm:h-11 sm:w-11">
              <Clock className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.09em] text-brand sm:mt-8">
              Графік роботи
            </p>
            <p className="mt-2 text-[0.95rem] font-medium leading-snug text-ink">
              Пн–Пт: 09:00 – 17:30
            </p>
            <p className="mt-2 text-xs text-ink-muted">Сб: 09:00 – 14:00 · Нд: вихідний</p>
          </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Slide 3: Contact Form + Map matching screenshot */}
      <section className="bg-white pb-16 pt-6 sm:pb-20 md:pb-28 md:pt-10">
        <div className="container-clinic grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          <ScrollReveal className="lg:col-span-6">
            <ContactForm services={localizedServices} doctors={doctors} />
          </ScrollReveal>

          <ScrollReveal delay={80} className="lg:col-span-6 lg:pt-2">
            <p className="eyebrow-dot text-brand">Наша локація</p>
            <h2 className="mt-3 text-[1.9rem] font-normal leading-[1.1] tracking-[-0.035em] text-ink sm:text-[2.9rem]">
              Знайдіть нас у Дрогобичі.
            </h2>
            <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed text-ink-muted sm:text-base">
              Завітайте до медичного центру ВенОм на {CLINIC_UK.address} та відчуйте спокійний,
              сучасний підхід до діагностики.
            </p>

            <div className="mt-6 overflow-hidden rounded-[22px] border border-border-subtle/80 bg-[#f4f5f7] sm:mt-7 sm:rounded-[24px]">
              <div className="relative h-[300px] w-full sm:h-[380px] lg:h-[430px]">
                <iframe
                  title={`Карта проїзду до ${CLINIC_UK.name}`}
                  src="https://maps.google.com/maps?q=49.3516,23.5055&hl=uk&z=16&output=embed"
                  className="h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <a
                  href={clinic.messengers?.googleMapsUrl || CLINIC_UK.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-brand shadow-md transition-colors hover:bg-[#edf4ff]"
                >
                  Відкрити на Картах
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </PublicChrome>
  );
}
