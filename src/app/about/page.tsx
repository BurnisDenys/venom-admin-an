import type { Metadata } from "next";
import { Award, Check, Clock, HeartHandshake, ShieldCheck, Sparkles } from "lucide-react";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { CtaBanner } from "@/components/sections/CtaBanner";
import { PillLink } from "@/components/ui/PillButton";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { getRepository } from "@/lib/db";
import { resolveSiteMedia } from "@/lib/site-media";
import { CLINIC_UK } from "@/lib/home-uk";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Про нас",
  description:
    "Медичний центр ВенОм у Дрогобичі: сучасна УЗД та кардіологічна діагностика, наші цінності та команда лікарів.",
};

function pluralizeUk(count: number, one: string, few: string, many: string): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

const CORE_VALUES = [
  {
    num: "01",
    title: "Турбота",
    description: "Уважне та делікатне ставлення до кожного пацієнта.",
    icon: HeartHandshake,
    featured: false,
  },
  {
    num: "02",
    title: "Якість",
    description: "Високі стандарти точності у кожному дослідженні.",
    icon: Award,
    featured: false,
  },
  {
    num: "03",
    title: "Інновації",
    description: "Сучасне обладнання для УЗД, судин і кардіології.",
    icon: Sparkles,
    featured: true,
  },
  {
    num: "04",
    title: "Чесність",
    description: "Зрозумілі пояснення та відкриті рекомендації.",
    icon: ShieldCheck,
    featured: false,
  },
  {
    num: "05",
    title: "Пацієнт у центрі",
    description: "Прийом за часом, спокій та комфорт без черг.",
    icon: Clock,
    featured: false,
  },
] as const;

export default async function AboutPage() {
  const repo = getRepository();
  const [clinic, doctors, { services }] = await Promise.all([
    repo.getClinic(),
    repo.listDoctors(),
    repo.getServices(),
  ]);
  const siteMedia = resolveSiteMedia(clinic.siteMedia);

  const doctorsLabel = pluralizeUk(doctors.length, "лікар", "лікарі", "лікарів");
  const servicesLabel = pluralizeUk(services.length, "обстеження", "обстеження", "обстежень");

  const storyHighlights = [
    `${CLINIC_UK.city}, ${CLINIC_UK.address}`,
    `${doctors.length} ${doctorsLabel} · ${services.length} видів ${servicesLabel}`,
    "Цифрове УЗД, ЕКГ, ЕхоКГ та консультація одразу",
  ];

  return (
    <PublicChrome locale="uk">
      {/* S1: Full-bleed Photo Hero matching Contact & Blog */}
      <section className="relative overflow-hidden bg-[#0a1a3a] text-white">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={siteMedia.aboutHero}
            alt="Рецепція та хол медичного центру ВенОм"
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
                Про {CLINIC_UK.shortName}
              </span>
              <h1 className="animate-hero-up-delay-1 mt-4 text-[2.05rem] font-normal leading-[1.08] tracking-[-0.035em] sm:mt-5 sm:text-5xl lg:text-[4.15rem]">
                Турбота, що більше
                <br />
                за обстеження.
              </h1>
            </div>

            <p className="animate-hero-up-delay-2 max-w-xs text-[0.95rem] leading-relaxed text-white/85 sm:text-base lg:max-w-sm">
              Сучасна діагностика, уважні лікарі та щира турбота про кожного пацієнта у{" "}
              {CLINIC_UK.city}і.
            </p>
          </div>
        </div>
      </section>

      {/* S2: Our Story — appears smoothly on scroll */}
      <section className="bg-white py-16 sm:py-20 md:py-24 lg:py-28">
        <div className="container-clinic grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-16">
          <ScrollReveal className="lg:col-span-6">
            <div className="overflow-hidden rounded-[1.75rem] bg-surface-muted shadow-[var(--shadow-card)] sm:rounded-[2rem]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={siteMedia.aboutStory}
                alt="Ультразвукова діагностика експертного класу у медичному центрі ВенОм"
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full object-cover object-center sm:aspect-[16/11] lg:aspect-[4/4.3]"
              />
            </div>
          </ScrollReveal>

          <ScrollReveal delay={90} className="lg:col-span-6">
            <p className="eyebrow-dot text-brand">Наша історія</p>
            <h2 className="mt-3 text-3xl font-normal leading-[1.08] tracking-[-0.03em] text-ink sm:text-4xl lg:text-[2.85rem]">
              Створено для
              <br />
              комфортної діагностики.
            </h2>
            <p className="mt-5 max-w-lg text-[0.95rem] leading-relaxed text-ink-body sm:text-base">
              {CLINIC_UK.name} у {CLINIC_UK.city}і поєднує точну судинну, кардіологічну та
              УЗД-діагностику зі спокійною атмосферою. Огляд, висновок і пояснення лікаря — за один
              візит.
            </p>

            <ul className="mt-7 space-y-3.5">
              {storyHighlights.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 text-sm font-medium text-ink sm:text-[0.95rem]"
                >
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                    <Check className="h-3.5 w-3.5 stroke-[2.2]" aria-hidden="true" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-3 text-xs text-ink-muted sm:text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3.5 py-1.5 font-medium text-ink">
                <span className="text-brand" aria-hidden="true">
                  ★
                </span>
                {clinic.rating}/5 у Google
              </span>
              <span>{clinic.reviewCount}+ відгуків пацієнтів</span>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* S3: Core Values — 3×2 grid matching reference screenshots */}
      <section className="bg-white py-12 sm:py-16 md:py-20">
        <div className="container-clinic">
          <ScrollReveal>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="eyebrow-dot text-brand">Наші цінності</p>
                <h2 className="mt-3 text-3xl font-normal leading-[1.08] tracking-[-0.03em] text-ink sm:text-4xl lg:text-[2.85rem]">
                  Принципи
                  <br />
                  кожного візиту.
                </h2>
              </div>
              <p className="max-w-xs text-[0.95rem] leading-relaxed text-ink-body sm:text-base lg:pb-1">
                Наш підхід до кожного пацієнта, обстеження та результату.
              </p>
            </div>
          </ScrollReveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {CORE_VALUES.map((item, index) => {
              const Icon = item.icon;
              return (
                <ScrollReveal key={item.num} delay={index * 55}>
                  <article className="group flex h-full min-h-[220px] flex-col justify-between rounded-[1.5rem] border border-border-subtle/70 bg-white p-6 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-brand hover:bg-brand hover:shadow-[0_14px_30px_-16px_rgba(11,99,246,0.35)] sm:min-h-[260px] sm:rounded-[1.75rem] sm:p-7">
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-sm font-medium text-brand transition-colors duration-300 ease-out group-hover:text-white/90">
                        {item.num}
                      </span>
                      <span
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft/60 text-brand transition-colors duration-300 ease-out group-hover:bg-white/15 group-hover:text-white"
                        aria-hidden="true"
                      >
                        <Icon className="h-[18px] w-[18px] stroke-[1.9]" />
                      </span>
                    </div>

                    <div className="mt-10">
                      <h3 className="text-xl font-medium tracking-[-0.02em] text-ink transition-colors duration-300 ease-out group-hover:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-body transition-colors duration-300 ease-out group-hover:text-white/85">
                        {item.description}
                      </p>
                    </div>
                  </article>
                </ScrollReveal>
              );
            })}

            {/* Card 06: Dark CTA Card matching reference screenshot */}
            <ScrollReveal delay={CORE_VALUES.length * 55}>
              <article className="flex h-full min-h-[220px] flex-col justify-between rounded-[1.5rem] bg-[#05080f] p-6 text-white sm:min-h-[260px] sm:rounded-[1.75rem] sm:p-7">
                <h3 className="max-w-[14ch] text-2xl font-normal leading-[1.14] tracking-[-0.025em] sm:text-[1.7rem]">
                  Переконайтесь на власному досвіді.
                </h3>

                <div className="mt-8">
                  <PillLink
                    href="/contact"
                    variant="primary"
                    size="md"
                    className="w-full sm:w-auto"
                  >
                    Записатись на прийом
                  </PillLink>
                </div>
              </article>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* S4: Bottom Blue Split CTA Card matching reference screenshot */}
      <ScrollReveal>
        <CtaBanner
          eyebrow="Запис на візит"
          title="Ваше здоров'я — наш пріоритет."
          description="Точна діагностика та турботлива команда ВенОм у Дрогобичі."
          primaryLabel="Записатись на прийом"
          primaryHref="/contact"
          secondaryLabel="Наша команда"
          secondaryHref="/doctors"
          imageUrl={siteMedia.aboutCta}
          imageAlt="Лікар медичного центру ВенОм проводить діагностику пацієнту"
          imageClassName="object-[72%_25%]"
          className="pb-16 pt-12 sm:pb-20 md:pb-24"
        />
      </ScrollReveal>
    </PublicChrome>
  );
}
