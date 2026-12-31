import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Phone } from "lucide-react";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { FaqAccordion } from "@/components/sections/FaqAccordion";
import { ServiceCard } from "@/components/services/ServiceCard";
import { PillLink } from "@/components/ui/PillButton";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { getRepository } from "@/lib/db";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildServiceJsonLd,
  resolveCanonicalBase,
} from "@/lib/seo";
import {
  CLINIC_UK,
  getServiceDetailUk,
  localizeServiceCategoryUk,
  localizeServiceUk,
} from "@/lib/home-uk";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { services } = await getRepository().getServices();
  const raw = services.find((s) => s.slug === slug && s.active !== false);
  if (!raw) {
    return { title: "Послугу не знайдено" };
  }
  const service = localizeServiceUk(raw);
  const description = `${service.title} у медичному центрі «ВенОм» у Дрогобичі (${service.priceLabel}). ${service.note}`;
  return {
    title: `${service.title} — Дрогобич`,
    description,
    alternates: { canonical: `/services/${service.slug}` },
    openGraph: {
      title: `${service.title} | Медичний центр «ВенОм»`,
      description,
      url: `/services/${service.slug}`,
      type: "website",
    },
  };
}

export default async function ServiceDetailPage({ params }: Props) {
  const { slug } = await params;
  const repo = getRepository();
  const [{ categories, services }, clinic] = await Promise.all([
    repo.getServices(),
    repo.getClinic(),
  ]);

  const activeServices = services.filter((s) => s.active !== false).map(localizeServiceUk);
  const service = activeServices.find((s) => s.slug === slug);
  if (!service) {
    notFound();
  }

  const localizedCategories = categories.map(localizeServiceCategoryUk);
  const category = localizedCategories.find((c) => c.slug === service.category);
  const detail = getServiceDetailUk(service);
  const baseUrl = resolveCanonicalBase(clinic.seoCanonicalBase);
  const serviceJsonLd = buildServiceJsonLd(service, clinic, baseUrl, category?.title);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Головна", path: "/" },
      { name: "Послуги та ціни", path: "/services" },
      { name: service.title, path: `/services/${service.slug}` },
    ],
    baseUrl
  );
  const faqJsonLd = buildFaqJsonLd(detail.faqs);

  const sameCategory = activeServices.filter(
    (s) => s.slug !== service.slug && s.category === service.category
  );
  const otherServices = activeServices.filter(
    (s) => s.slug !== service.slug && s.category !== service.category
  );
  const relatedServices = [...sameCategory, ...otherServices].slice(0, 3);

  return (
    <PublicChrome locale="uk">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {faqJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      ) : null}
      {/* 1. Hero: Full-bleed photo + category pill + title + short description */}
      <section className="relative overflow-hidden bg-[#0a1a3a] text-white">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={detail.heroImage}
            alt={detail.heroAlt}
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,22,48,0.22)_0%,rgba(12,22,48,0.48)_54%,rgba(7,18,46,0.88)_100%)]" />
        </div>

        <div className="container-clinic relative flex min-h-[380px] flex-col justify-between pb-9 pt-6 sm:min-h-[470px] sm:pb-14 sm:pt-8 lg:min-h-[540px] lg:pb-18 lg:pt-10">
          <Link
            href="/services"
            className="inline-flex items-center gap-2 self-start rounded-full border border-white/25 bg-[#071430]/45 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md transition-colors duration-200 hover:bg-[#071430]/65 sm:px-4 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Назад до послуг</span>
          </Link>

          <div className="mt-10 flex flex-col gap-4 sm:gap-6 md:flex-row md:items-end md:justify-between md:gap-10">
            <div className="max-w-2xl">
              <span className="animate-hero-up inline-flex items-center rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md sm:px-4 sm:text-sm">
                {category?.title ?? "Послуги клініки"}
              </span>
              <h1 className="animate-hero-up-delay-1 mt-4 text-[2.05rem] font-normal leading-[1.08] tracking-[-0.035em] sm:mt-5 sm:text-5xl lg:text-[4rem]">
                {service.title}
              </h1>
            </div>

            <p className="animate-hero-up-delay-2 max-w-xs text-[0.95rem] leading-relaxed text-white/85 sm:text-base lg:max-w-sm">
              {service.note}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Overview + Sticky Details Card */}
      <section className="bg-white py-14 md:py-20">
        <div className="container-clinic grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
          <div className="lg:col-span-7">
            <p className="eyebrow-dot text-brand">Огляд</p>
            <h2 className="mt-3 text-3xl font-normal leading-[1.1] tracking-[-0.03em] text-ink sm:text-[2.5rem]">
              {detail.overviewTitle}
            </h2>

            <div className="mt-6 space-y-4 text-[0.975rem] leading-relaxed text-ink-body">
              {detail.overviewParagraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-9 space-y-6">
              <div>
                <h3 className="text-xl font-normal tracking-[-0.02em] text-ink">
                  Як проходить обстеження
                </h3>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-body">
                  {detail.whatToExpect}
                </p>
              </div>

              <div>
                <h3 className="text-xl font-normal tracking-[-0.02em] text-ink">
                  Підготовка та рекомендації
                </h3>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-body">
                  {detail.aftercare}
                </p>
              </div>
            </div>
          </div>

          <aside className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="rounded-3xl border border-border-subtle bg-surface-subtle p-6 sm:p-8">
              <h3 className="text-2xl font-normal tracking-[-0.02em] text-ink">
                Деталі послуги
              </h3>

              <dl className="mt-5 divide-y divide-border-subtle text-sm">
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-ink-muted">Категорія</dt>
                  <dd className="font-medium text-ink">
                    {category?.shortTitle ?? "Діагностика"}
                  </dd>
                </div>
                {service.durationMin ? (
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="text-ink-muted">Тривалість</dt>
                    <dd className="font-medium text-ink">{service.durationMin} хв</dd>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-ink-muted">Вартість</dt>
                  <dd className="font-medium text-ink">{service.priceLabel}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-ink-muted">Консультація</dt>
                  <dd className="font-medium text-ink">Одразу після візиту</dd>
                </div>
              </dl>

              <div className="mt-6 border-t border-border-subtle pt-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-brand">
                  Ключові переваги
                </p>
                <ul className="mt-3.5 space-y-2.5">
                  {service.details.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm leading-snug text-ink"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 flex flex-col gap-2.5">
                <PillLink
                  href="/contact"
                  variant="primary"
                  size="lg"
                  className="w-full"
                >
                  Записатись на прийом
                </PillLink>
                <a
                  href={CLINIC_UK.phoneHref}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border-subtle bg-white px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  <Phone className="h-4 w-4 text-brand" aria-hidden="true" />
                  Зателефонувати {CLINIC_UK.phone}
                </a>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* 3. What's Included + Common Questions */}
      <section className="border-t border-border-subtle bg-surface-subtle py-14 md:py-20">
        <div className="container-clinic grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
          <div className="lg:col-span-5">
            <p className="eyebrow-dot text-brand">Що включено</p>
            <h2 className="mt-3 text-3xl font-normal leading-[1.08] tracking-[-0.03em] text-ink sm:text-[2.5rem]">
              Усе необхідне у вашому візиті.
            </h2>

            <ul className="mt-6 space-y-3">
              {detail.includedItems.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-[0.95rem] text-ink-body"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            <h3 className="text-2xl font-normal tracking-[-0.02em] text-ink">
              Поширені питання
            </h3>
            <div className="mt-5">
              <FaqAccordion items={detail.faqs} variant="light" defaultOpenIndex={-1} />
            </div>
          </div>
        </div>
      </section>

      {/* 4. Related Services */}
      {relatedServices.length > 0 ? (
        <section className="border-t border-border-subtle bg-white py-14 md:py-20">
          <div className="container-clinic">
            <ScrollReveal>
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-xl">
                  <p className="eyebrow-dot text-brand">Дізнайтеся більше</p>
                  <h2 className="mt-3 text-3xl font-normal tracking-[-0.03em] text-ink sm:text-4xl">
                    Пов&apos;язані послуги.
                  </h2>
                  <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-body">
                    Інші обстеження та консультації, які пацієнти часто поєднують для комплексної
                    перевірки здоров&apos;я.
                  </p>
                </div>

                <PillLink href="/services" variant="dark" size="md" className="shrink-0">
                  Усі послуги
                </PillLink>
              </div>
            </ScrollReveal>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {relatedServices.map((rel) => {
                const relCategory = localizedCategories.find((c) => c.slug === rel.category);
                const relDetail = getServiceDetailUk(rel);
                return (
                  <ServiceCard
                    key={rel.id}
                    service={rel}
                    categoryLabel={relCategory?.shortTitle ?? "Послуга"}
                    imageUrl={relDetail.heroImage}
                  />
                );
              })}
            </div>
          </div>
        </section>
      ) : null}
    </PublicChrome>
  );
}
