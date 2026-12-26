import type { Metadata } from "next";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { ServiceCard } from "@/components/services/ServiceCard";
import { CtaBanner } from "@/components/sections/CtaBanner";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { getRepository } from "@/lib/db";
import { resolveSiteMedia } from "@/lib/site-media";
import { getServiceDetailUk, localizeServiceCategoryUk, localizeServiceUk } from "@/lib/home-uk";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Послуги",
  description:
    "УЗД судин, флебологія, ехокардіографія, ЕКГ, холтерівське моніторування та діагностичне УЗД у медичному центрі ВенОм у Дрогобичі.",
};

const STANDARD_STEPS = [
  "01 Короткий огляд",
  "02 Точне УЗД",
  "03 Розбір результатів",
  "04 Консультація одразу",
];

export default async function ServicesPage() {
  const repo = getRepository();
  const [{ categories, services }, clinic] = await Promise.all([
    repo.getServices(),
    repo.getClinic(),
  ]);
  const siteMedia = resolveSiteMedia(clinic.siteMedia);
  const localizedCategories = categories.map(localizeServiceCategoryUk);
  const localizedServices = services.filter((s) => s.active !== false).map(localizeServiceUk);
  const coreSix = localizedServices.filter((s) => s.featured);

  return (
    <PublicChrome locale="uk">
      {/* S1: Full-bleed Photo Hero matching Contact & Blog */}
      <section className="relative overflow-hidden bg-[#0a1a3a] text-white">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={siteMedia.servicesHero}
            alt="Кабінет ультразвукової діагностики медичного центру ВенОм"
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
                Наші послуги
              </span>
              <h1 className="animate-hero-up-delay-1 mt-4 text-[2.05rem] font-normal leading-[1.08] tracking-[-0.035em] sm:mt-5 sm:text-5xl lg:text-[4.15rem]">
                Діагностика серця,
                <br />
                судин та УЗД.
              </h1>
            </div>

            <p className="animate-hero-up-delay-2 max-w-xs text-[0.95rem] leading-relaxed text-white/85 sm:text-base lg:max-w-sm">
              УЗД судин, кардіологія та ультразвукові обстеження з консультацією одразу після
              сканування.
            </p>
          </div>
        </div>
      </section>

      {/* S2: Overview (6 Core Treatments) */}
      <section className="bg-white py-16 md:py-20">
        <div className="container-clinic">
          <ScrollReveal>
            <p className="eyebrow-dot text-brand">Основні напрямки</p>
            <h2 className="mt-3 text-3xl font-normal tracking-[-0.035em] text-ink sm:text-4xl">
              Шість ключових обстежень.
            </h2>
            <p className="mt-2 max-w-2xl text-base text-ink-body">
              Серцево-судинна діагностика та флебологія з чітким планом дій одразу після візиту.
            </p>
          </ScrollReveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {coreSix.map((service, index) => {
              const cat = localizedCategories.find((c) => c.slug === service.category);
              const detail = getServiceDetailUk(service);
              return (
                <ScrollReveal key={`core-${service.id}`} delay={index * 50}>
                  <ServiceCard
                    service={service}
                    categoryLabel={cat?.shortTitle ?? "Послуга"}
                    imageUrl={detail.heroImage}
                  />
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* S3: In Detail (Full categorized list + 4-step standard) */}
      <section className="border-t border-border-subtle bg-surface-subtle py-16 md:py-20">
        <div className="container-clinic">
          <ScrollReveal className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="eyebrow-dot text-brand">Детальніше</p>
              <h2 className="mt-3 text-3xl font-normal tracking-[-0.035em] text-ink sm:text-4xl">
                Усі обстеження та що в них входить.
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {STANDARD_STEPS.map((step) => (
                <span
                  key={step}
                  className="rounded-full border border-border-subtle bg-white px-3 py-1 text-xs font-medium text-ink-secondary"
                >
                  {step}
                </span>
              ))}
            </div>
          </ScrollReveal>

          <div className="mt-12 space-y-12">
            {localizedCategories.map((category) => {
              const groupServices = localizedServices.filter((s) => s.category === category.slug);
              return (
                <div key={category.slug} id={category.slug} className="scroll-mt-24">
                  <ScrollReveal className="mb-5 flex flex-wrap items-end justify-between gap-2 border-b border-border-subtle pb-4">
                    <div>
                      <h3 className="text-2xl font-medium tracking-tight text-ink">
                        {category.title}
                      </h3>
                      <p className="mt-1 text-sm text-ink-muted">{category.summary}</p>
                    </div>
                  </ScrollReveal>

                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {groupServices.map((service, index) => {
                      const detail = getServiceDetailUk(service);
                      return (
                        <ScrollReveal key={service.id} delay={(index % 3) * 65}>
                          <ServiceCard
                            service={service}
                            categoryLabel={category.shortTitle}
                            imageUrl={detail.heroImage}
                          />
                        </ScrollReveal>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* S4: CTA */}
      <ScrollReveal>
        <CtaBanner
          eyebrow="Запис на візит"
          title="Не знаєте, яке обстеження обрати?"
          description="Наша команда допоможе підібрати потрібну діагностику та спеціаліста."
          primaryLabel="Зв'язатись із нами"
          primaryHref="/contact"
          secondaryLabel="Записатись на прийом"
          secondaryHref="/contact"
          imageUrl={siteMedia.servicesCta}
          imageAlt="Лікар медичного центру ВенОм проводить обстеження"
          imageClassName="object-[72%_25%]"
        />
      </ScrollReveal>
    </PublicChrome>
  );
}
