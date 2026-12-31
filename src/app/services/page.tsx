import type { Metadata } from "next";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { ServicesCatalogClient } from "@/components/services/ServicesCatalogClient";
import { CtaBanner } from "@/components/sections/CtaBanner";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { getRepository } from "@/lib/db";
import { resolveSiteMedia } from "@/lib/site-media";
import { localizeServiceCategoryUk, localizeServiceUk } from "@/lib/home-uk";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Послуги та ціни",
  description:
    "УЗД судин, лазерна коагуляція вен, склеротерапія, кардіологія, травматологія, гінекологія, чек-ап пакети та консультації вузьких спеціалістів у медичному центрі ВенОм у Дрогобичі.",
};

const STANDARD_STEPS = [
  "01 Короткий огляд",
  "02 Точне УЗД",
  "03 Розбір результатів",
  "04 Консультація одразу",
];

export default async function ServicesPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const initialQuery = resolvedSearchParams?.q?.trim() ?? "";
  const repo = getRepository();
  const [{ categories, services }, clinic] = await Promise.all([
    repo.getServices(),
    repo.getClinic(),
  ]);
  const siteMedia = resolveSiteMedia(clinic.siteMedia);
  const localizedCategories = categories.map(localizeServiceCategoryUk);
  const localizedServices = services.filter((s) => s.active !== false).map(localizeServiceUk);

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
            className="animate-hero-bg h-full w-full object-cover object-center"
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
                Діагностика, лікування
                <br />
                та консультації.
              </h1>
            </div>

            <p className="animate-hero-up-delay-2 max-w-xs text-[0.95rem] leading-relaxed text-white/85 sm:text-base lg:max-w-sm">
              Широкий спектр УЗД, судинна хірургія, кардіологія, травматологія, гінекологія та
              консультації вузьких спеціалістів.
            </p>
          </div>
        </div>
      </section>

      {/* S2: Compact Filterable Services & Prices Catalog */}
      <section className="bg-surface-subtle py-14 md:py-20">
        <div className="container-clinic">
          <ScrollReveal className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="eyebrow-dot text-brand">Послуги та ціни</p>
              <h2 className="mt-3 text-3xl font-normal tracking-[-0.035em] text-ink sm:text-4xl">
                Усі обстеження та консультації.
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

          <ServicesCatalogClient
            categories={localizedCategories}
            services={localizedServices}
            initialQuery={initialQuery}
          />
        </div>
      </section>

      {/* S3: CTA */}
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
