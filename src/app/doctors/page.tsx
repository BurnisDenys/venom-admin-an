import type { Metadata } from "next";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { TeamGridClient } from "@/components/doctors/TeamGridClient";
import { CtaBanner } from "@/components/sections/CtaBanner";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { getRepository } from "@/lib/db";
import { resolveSiteMedia } from "@/lib/site-media";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Наша команда",
  description:
    "Команда кваліфікованих лікарів та спеціалістів медичного центру ВенОм у Дрогобичі: судинні хірурги, кардіологи, травматологи, лікарі УЗД, неврологи, уролог, онколог, терапевт та ендокринолог.",
};

export default async function DoctorsPage({
  searchParams,
}: {
  searchParams: Promise<{ specialty?: string }>;
}) {
  const repo = getRepository();
  const [{ specialty }, doctors, clinic] = await Promise.all([
    searchParams,
    repo.listDoctors(),
    repo.getClinic(),
  ]);
  const siteMedia = resolveSiteMedia(clinic.siteMedia);

  return (
    <PublicChrome locale="uk">
      {/* S1: Full-bleed Photo Hero matching About, Services & Contact */}
      <section className="relative overflow-hidden bg-[#0a1a3a] text-white">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={siteMedia.doctorsHero}
            alt="Кабінет діагностики та медичне обладнання центру ВенОм"
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,22,48,0.12)_0%,rgba(12,22,48,0.36)_54%,rgba(7,18,46,0.88)_100%)]" />
        </div>

        <div className="container-clinic relative flex min-h-[380px] flex-col justify-end pb-9 pt-20 sm:min-h-[490px] sm:pb-16 sm:pt-24 lg:min-h-[560px] lg:pb-20">
          <div className="flex flex-col gap-4 sm:gap-6 md:flex-row md:items-end md:justify-between md:gap-10">
            <div className="max-w-2xl">
              <span className="animate-hero-up inline-flex items-center rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md sm:px-4 sm:text-sm">
                Наша команда
              </span>
              <h1 className="animate-hero-up-delay-1 mt-4 text-[2.05rem] font-normal leading-[1.08] tracking-[-0.035em] sm:mt-5 sm:text-5xl lg:text-[4.15rem]">
                Досвідчені фахівці,
                <br />
                індивідуальна турбота.
              </h1>
            </div>

            <p className="animate-hero-up-delay-2 max-w-xs text-[0.95rem] leading-relaxed text-white/85 sm:text-base lg:max-w-sm">
              Кваліфіковані лікарі та спеціалісти медичного центру VenOM у
              Дрогобичі.
            </p>
          </div>
        </div>
      </section>

      {/* S2: Team Directory */}
      <section className="bg-white pb-16 pt-12 sm:pt-16 md:pb-24 md:pt-20">
        <ScrollReveal className="container-clinic">
          <TeamGridClient doctors={doctors} locale="uk" initialSpecialty={specialty} />
        </ScrollReveal>
      </section>

      {/* Bottom blue CTA card */}
      <ScrollReveal>
        <CtaBanner
          eyebrow="Запис на візит"
          title="Оберіть свого спеціаліста."
          description="Довірте діагностику та лікування команді ВенОм у Дрогобичі."
          primaryLabel="Записатись на прийом"
          primaryHref="/contact"
          secondaryLabel="Контакти"
          secondaryHref="/contact"
          imageUrl={siteMedia.doctorsCta}
          imageAlt="Обладнання та кабінет медичного центру ВенОм"
          imageClassName="object-center"
          className="pb-16 pt-4 sm:pb-20 md:pb-24"
        />
      </ScrollReveal>
    </PublicChrome>
  );
}
