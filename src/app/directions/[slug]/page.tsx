import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { DoctorCard } from "@/components/doctors/DoctorCard";
import { ServiceCard } from "@/components/services/ServiceCard";
import { BookingForm } from "@/components/forms/BookingForm";
import { PillLink } from "@/components/ui/PillButton";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { DIRECTION_BY_SLUG } from "@/lib/directions";
import { getRepository } from "@/lib/db";
import { buildBreadcrumbJsonLd, resolveCanonicalBase } from "@/lib/seo";
import { resolveSiteMedia } from "@/lib/site-media";
import {
  getServiceDetailUk,
  localizeDoctorUk,
  localizeServiceCategoryUk,
  localizeServiceUk,
} from "@/lib/home-uk";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const direction = DIRECTION_BY_SLUG.get(slug);
  if (!direction) {
    return { title: "Напрямок не знайдено" };
  }
  return {
    title: `${direction.title} — Напрямки клініки`,
    description: direction.shortDescription,
    alternates: { canonical: `/directions/${direction.slug}` },
    openGraph: {
      title: `${direction.title} | Медичний центр «ВенОм» Дрогобич`,
      description: direction.shortDescription,
      url: `/directions/${direction.slug}`,
      images: direction.image ? [{ url: direction.image, alt: direction.title }] : undefined,
    },
  };
}

export default async function DirectionDetailPage({ params }: Props) {
  const { slug } = await params;
  const direction = DIRECTION_BY_SLUG.get(slug);
  if (!direction) {
    notFound();
  }

  const repo = getRepository();
  const [{ services, categories }, doctors, clinic] = await Promise.all([
    repo.getServices(),
    repo.listDoctors(),
    repo.getClinic(),
  ]);
  const siteMedia = resolveSiteMedia(clinic.siteMedia);
  const directionImage = siteMedia.directionImages[direction.slug] || direction.image;

  const localizedDoctors = doctors.map(localizeDoctorUk);
  const matchingSet = new Set(direction.matchingBadges);
  const directionDoctors = localizedDoctors.filter((d) =>
    matchingSet.has(d.specialtyBadge)
  );

  const activeServices = services
    .filter((s) => s.active !== false)
    .map(localizeServiceUk);
  const localizedCategories = categories.map(localizeServiceCategoryUk);

  const directionServices = activeServices
    .filter((s) => direction.serviceCategories.includes(s.category))
    .slice(0, 6);

  const baseUrl = resolveCanonicalBase(clinic.seoCanonicalBase);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Головна", path: "/" },
      { name: direction.title, path: `/directions/${direction.slug}` },
    ],
    baseUrl
  );

  return (
    <PublicChrome locale="uk">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {/* S1: Full-bleed Photo Hero */}
      <section className="relative overflow-hidden bg-[#0a1a3a] text-white">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={direction.image}
            alt={direction.title}
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,22,48,0.16)_0%,rgba(12,22,48,0.38)_54%,rgba(7,18,46,0.86)_100%)]" />
        </div>

        <div className="container-clinic relative flex min-h-[380px] flex-col justify-between pb-9 pt-6 sm:min-h-[490px] sm:pb-16 sm:pt-8 lg:min-h-[560px] lg:pb-20 lg:pt-10">
          <Link
            href="/#directions"
            className="inline-flex items-center gap-2 self-start rounded-full border border-white/25 bg-[#071430]/45 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md transition-colors duration-200 hover:bg-[#071430]/65 sm:px-4 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Усі напрямки</span>
          </Link>

          <div className="mt-10 flex flex-col gap-4 sm:gap-6 md:flex-row md:items-end md:justify-between md:gap-10">
            <div className="max-w-2xl">
              <span className="animate-hero-up inline-flex items-center rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md sm:px-4 sm:text-sm">
                Напрямок клініки
              </span>
              <h1 className="animate-hero-up-delay-1 mt-4 text-[2.05rem] font-normal leading-[1.08] tracking-[-0.035em] sm:mt-5 sm:text-5xl lg:text-[4.15rem]">
                {direction.title}
              </h1>
            </div>

            <p className="animate-hero-up-delay-2 max-w-xs text-[0.95rem] leading-relaxed text-white/85 sm:text-base lg:max-w-sm">
              {direction.shortDescription}
            </p>
          </div>
        </div>
      </section>

      {/* S2: Split Photo + Description & Highlights */}
      <section className="bg-white py-14 sm:py-16 md:py-24">
        <ScrollReveal className="container-clinic grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-14">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-[1.75rem] border border-border-subtle bg-surface-subtle">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={directionImage}
                alt={direction.title}
                className="aspect-[4/3.3] w-full object-cover object-center"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="eyebrow-dot text-brand">Про напрямок</p>
            <h2 className="mt-2.5 text-2xl font-normal leading-[1.12] tracking-[-0.03em] text-ink sm:text-3xl">
              Діагностика та лікування у напрямку «{direction.badge}»
            </h2>
            <p className="mt-4 text-[0.95rem] leading-relaxed text-ink-body sm:text-base">
              {direction.fullDescription}
            </p>

            <ul className="mt-6 space-y-3">
              {direction.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-sm font-medium text-ink sm:text-[0.95rem]"
                >
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                    <Check className="h-3.5 w-3.5 stroke-[2.2]" aria-hidden="true" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <PillLink href="#direction-booking" variant="primary" size="lg" arrow>
                Записатись до фахівця
              </PillLink>
              <Link
                href="/doctors"
                className="inline-flex items-center px-2 py-2 text-sm font-medium text-ink-body transition-colors hover:text-brand"
              >
                Усі лікарі
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* S3: Фахівці напряму */}
      {directionDoctors.length > 0 ? (
        <section
          id="direction-doctors"
          className="border-t border-border-subtle bg-surface-subtle py-14 sm:py-16 md:py-24"
        >
          <ScrollReveal className="container-clinic">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow-dot text-brand">Команда</p>
                <h2 className="mt-2.5 text-2xl font-normal leading-[1.12] tracking-[-0.03em] text-ink sm:text-3xl">
                  Фахівці напряму.
                </h2>
              </div>
              <PillLink href="/doctors" variant="outline" size="md">
                Уся команда клініки
              </PillLink>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {directionDoctors.map((doctor, index) => (
                <DoctorCard
                  key={doctor.id}
                  doctor={doctor}
                  locale="uk"
                  toneIndex={index}
                />
              ))}
            </div>
          </ScrollReveal>
        </section>
      ) : null}

      {/* S4: Послуги напряму */}
      {directionServices.length > 0 ? (
        <section className="border-t border-border-subtle bg-white py-14 sm:py-16 md:py-24">
          <ScrollReveal className="container-clinic">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow-dot text-brand">Послуги</p>
                <h2 className="mt-2.5 text-2xl font-normal leading-[1.12] tracking-[-0.03em] text-ink sm:text-3xl">
                  Обстеження та консультації напряму.
                </h2>
              </div>
              <PillLink href="/services" variant="outline" size="md">
                Усі послуги
              </PillLink>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {directionServices.map((service) => {
                const cat = localizedCategories.find((c) => c.slug === service.category);
                const detail = getServiceDetailUk(service);
                return (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    categoryLabel={cat?.shortTitle ?? "Послуга"}
                    imageUrl={detail.heroImage}
                  />
                );
              })}
            </div>
          </ScrollReveal>
        </section>
      ) : null}

      {/* S5: Запис на прийом внизу */}
      <section
        id="direction-booking"
        className="border-t border-border-subtle bg-surface-subtle py-14 sm:py-16 md:py-24"
      >
        <div className="container-clinic grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
          <div className="lg:col-span-5 lg:pt-3">
            <p className="eyebrow-dot text-brand">Онлайн-запис</p>
            <h2 className="mt-3 text-2xl font-normal leading-[1.1] tracking-[-0.03em] text-ink sm:text-4xl">
              Запишіться на прийом у зручний час
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-body sm:text-base">
              Напрямок «{direction.badge}». Оберіть потрібну послугу та залиште контакти — адміністратор зателефонує протягом години в робочий час і підбере зручний час візиту.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                "Без передоплати онлайн",
                "Підтвердження запису телефоном",
                "Консультація та пояснення одразу після огляду",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 text-sm font-medium text-ink"
                >
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                    <Check className="h-3.5 w-3.5 stroke-[2.2]" aria-hidden="true" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            <BookingForm
              services={activeServices}
              doctors={directionDoctors.length > 0 ? directionDoctors : localizedDoctors}
              defaultDoctorId={directionDoctors[0]?.id}
              source="booking_page"
              locale="uk"
              showDoctorSelect
            />
          </div>
        </div>
      </section>
    </PublicChrome>
  );
}
