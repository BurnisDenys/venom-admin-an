import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Star } from "lucide-react";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { DoctorCard } from "@/components/doctors/DoctorCard";
import { BookingForm } from "@/components/forms/BookingForm";
import { CtaBanner } from "@/components/sections/CtaBanner";
import { ClinicDirectionsShowcase } from "@/components/sections/ClinicDirectionsShowcase";
import { FaqAccordion } from "@/components/sections/FaqAccordion";
import { PartnersMarquee } from "@/components/sections/PartnersMarquee";
import { TestimonialsSlider } from "@/components/sections/TestimonialsSlider";
import { PillLink } from "@/components/ui/PillButton";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { formatBlogDateUk } from "@/lib/blog-data";
import { getRepository } from "@/lib/db";
import { syncGoogleMapsRatingIfStale } from "@/lib/google-maps-sync";
import { resolveSiteMedia } from "@/lib/site-media";
import {
  buildClinicJsonLd,
  DEFAULT_OG_IMAGE,
  DEFAULT_SEO_DESCRIPTION,
  resolveCanonicalBase,
} from "@/lib/seo";
import {
  CLINIC_UK,
  HOME_FAQS_UK,
  localizeDoctorUk,
  localizeServiceUk,
} from "@/lib/home-uk";
import { getInitials } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const clinic = await getRepository().getClinic();
  const title =
    clinic.seoTitle?.trim() ||
    `${clinic.name} — УЗД судин, кардіологія та діагностика у Дрогобичі`;
  const description = clinic.seoDescription?.trim() || DEFAULT_SEO_DESCRIPTION;
  const ogImage = clinic.seoOgImage?.trim() || DEFAULT_OG_IMAGE;

  return {
    title,
    description,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      title,
      description,
      url: "/",
      images: [{ url: ogImage, width: 1200, height: 630, alt: clinic.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

const TRUST_AVATARS = [
  { initials: "ОМ", bg: "bg-[#dbeafe]", text: "text-[#0b63f6]" },
  { initials: "ІВ", bg: "bg-[#e0f2fe]", text: "text-[#0369a1]" },
  { initials: "НК", bg: "bg-[#e8f0fe]", text: "text-[#1d4ed8]" },
  { initials: "ТП", bg: "bg-[#eef2ff]", text: "text-[#4338ca]" },
];

export default async function HomePage() {
  // Never block SSR TTFB on external Google Maps sync — refresh in the background if stale
  void syncGoogleMapsRatingIfStale().catch(() => null);
  const repo = getRepository();
  const [clinic, { services }, doctors, latestBlogPosts, approvedReviews] = await Promise.all([
    repo.getClinic(),
    repo.getServices(),
    repo.listDoctors(),
    repo.listBlogPosts({ publishedOnly: true, limit: 3 }),
    repo.listReviews({ status: "approved" }),
  ]);

  const localizedServices = services.filter((s) => s.active !== false).map(localizeServiceUk);
  const localizedDoctors = doctors.map(localizeDoctorUk);
  const displayedDoctors = localizedDoctors.slice(0, 4);
  const siteMedia = resolveSiteMedia(clinic.siteMedia);
  const maxDoctorExperience = doctors.reduce(
    (max, doc) => Math.max(max, doc.experienceYears ?? 0),
    0
  );
  const experienceYears = clinic.experienceYears ?? (maxDoctorExperience > 0 ? maxDoctorExperience : 10);

  const heroStats = [
    { value: `${clinic.rating}/5`, label: "Рейтинг Google" },
    { value: `${clinic.reviewCount}+`, label: "Відгуків" },
    { value: String(doctors.length), label: "Спеціалістів" },
    { value: `${experienceYears}+`, label: "Років досвіду" },
  ];

  const jsonLd = buildClinicJsonLd(clinic, resolveCanonicalBase(clinic.seoCanonicalBase));

  return (
    <PublicChrome locale="uk">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Slide 1: Hero — bright crisp photo, light typography, clean hierarchy */}
      <section className="relative overflow-hidden bg-[#0a1a3a] text-white">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={siteMedia.homeHero}
            alt="Рецепція та вхідна зона медичного центру ВенОм"
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
          {/* Subtle directional scrim: keeps left text razor-sharp while letting the photo breathe */}
          <div className="absolute inset-0 bg-[linear-gradient(95deg,rgba(7,20,48,0.82)_0%,rgba(7,20,48,0.52)_48%,rgba(7,20,48,0.12)_100%)]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071430]/55 via-transparent to-transparent" />
        </div>

        <div className="container-clinic relative flex min-h-[470px] flex-col justify-between pb-6 pt-12 sm:min-h-[600px] sm:pb-8 sm:pt-24 lg:min-h-[calc(100svh-76px)] lg:max-h-[760px] lg:pb-10 lg:pt-24">
          <div className="my-auto max-w-xl py-2 sm:py-4">
            <h1 className="animate-hero-up-delay-1 text-[1.88rem] font-normal leading-[1.08] tracking-[-0.035em] sm:text-[2.75rem] lg:text-[3.75rem]">
              Точна діагностика
              <br />
              починається зі
              <br />
              спокійної турботи.
            </h1>

            <p className="animate-hero-up-delay-2 mt-3 max-w-md text-[0.9rem] leading-relaxed text-white/90 sm:mt-5 sm:text-base">
              УЗД судин і серця, кардіологія та консультація <span className="hidden sm:inline">вузьких спеціалістів</span> одразу після обстеження.
            </p>

            <div className="animate-hero-up-delay-3 mt-5 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <Link
                href="#booking"
                className="group inline-flex h-12 w-full cursor-pointer items-center justify-center gap-3.5 rounded-full bg-white pl-6 pr-2 text-[0.9375rem] font-medium text-ink shadow-sm whitespace-nowrap transition-[color,background-color,transform] duration-200 hover:bg-[#f2f4f7] active:scale-[0.97] sm:w-auto"
              >
                <span>Записатись на прийом</span>
                <span
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-white transition-colors duration-300 group-hover:bg-brand"
                  aria-hidden="true"
                >
                  <span className="relative flex h-4 w-4 items-center justify-center overflow-hidden">
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[150%]" />
                    <ArrowRight className="absolute h-4 w-4 -translate-x-[150%] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0" />
                  </span>
                </span>
              </Link>
              <PillLink
                href="#services"
                variant="ghost-light"
                size="lg"
                className="h-12 w-full border-white/30 bg-[#0b1b3a]/40 py-0 hover:bg-[#0b1b3a]/60 sm:w-auto"
              >
                Наші послуги
              </PillLink>
            </div>
          </div>

          {/* Slim frosted-glass bottom stat bar */}
          <div className="animate-hero-up-delay-4 mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-md sm:mt-8 sm:grid-cols-4 sm:gap-6 sm:px-7 sm:py-4">
            {heroStats.map((stat) => (
              <div key={stat.label} className="text-left sm:text-center">
                <p className="text-lg font-medium tracking-[-0.02em] text-white sm:text-2xl">
                  {stat.value}
                </p>
                <p className="text-[11px] text-white/80 sm:text-xs">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Partners & Equipment Marquee */}
      <PartnersMarquee />

      {/* Slide 2: Booking Form — clean minimal match to uploaded screenshot */}
      <section id="booking" className="bg-white py-16 md:py-24">
        <div className="container-clinic grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-16">
          <ScrollReveal className="lg:col-span-5 lg:pt-6">
            <h2 className="text-3xl font-normal leading-[1.08] tracking-[-0.03em] text-ink sm:text-[2.75rem]">
              Подбаймо про ваше
              <br className="hidden sm:block" /> здоров&apos;я разом.
            </h2>
            <p className="mt-3 hidden max-w-sm text-[0.95rem] leading-relaxed text-ink-body sm:mt-4 sm:block">
              Оберіть послугу та зручну дату — про решту подбаємо ми.
            </p>

            <ul className="mt-5 space-y-2.5 sm:mt-7 sm:space-y-3">
              {CLINIC_UK.highlights.map((item, idx) => (
                <li
                  key={item}
                  className="flex items-center gap-3 text-sm font-medium text-ink"
                >
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                    <Check className="h-3.5 w-3.5 stroke-[2.2]" aria-hidden="true" />
                  </span>
                  <span>
                    {idx === 3 ? `Рейтинг ${clinic.rating}★ (${clinic.reviewCount}+ відгуки)` : item}
                  </span>
                </li>
              ))}
            </ul>

            <p className="mt-6 text-sm leading-relaxed text-ink-body">
              <span className="font-medium text-ink">{CLINIC_UK.city}, {CLINIC_UK.address}</span>
              <br />
              {CLINIC_UK.hoursShort} · Нд — вихідний
            </p>
          </ScrollReveal>

          <ScrollReveal delay={100} className="lg:col-span-7">
            <BookingForm
              services={localizedServices}
              doctors={localizedDoctors}
              source="home_form"
              locale="uk"
              showDoctorSelect={false}
            />
          </ScrollReveal>
        </div>
      </section>

      {/* Slide 3 & 4: Sticky Trust section + Blue Curtain Parallax Showcase */}
      <div className="relative bg-white">
        {/* Slide 3: Trust Section — stays pinned while the blue sheet glides smoothly up */}
        <section className="sticky top-0 z-0 flex min-h-[70svh] items-center border-t border-border-subtle/70 bg-white pb-24 pt-20 sm:min-h-[76svh] sm:pb-32 sm:pt-24 md:pb-40 md:pt-28">
          <ScrollReveal className="container-clinic flex flex-col items-center text-center">
            <div className="flex items-center -space-x-2.5" aria-hidden="true">
              {TRUST_AVATARS.map((avatar) => (
                <span
                  key={avatar.initials}
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-full text-xs font-semibold ring-4 ring-white shadow-xs sm:h-14 sm:w-14 sm:text-sm ${avatar.bg} ${avatar.text}`}
                >
                  {avatar.initials}
                </span>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <div className="flex items-center gap-0.5" aria-label="Рейтинг 4.8 з 5">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star
                    key={idx}
                    className="h-4 w-4 fill-brand text-brand"
                    aria-hidden="true"
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-ink sm:text-sm">
                {clinic.rating}/5 · {clinic.reviewCount}+ відгуків пацієнтів
              </span>
            </div>

            <h2 className="mt-5 max-w-2xl text-3xl font-normal leading-[1.08] tracking-[-0.03em] text-ink sm:text-5xl">
              Нам довіряють пацієнти,
              <br />
              нас цінують за турботу.
            </h2>
            <p className="mt-3 hidden max-w-md text-[0.95rem] leading-relaxed text-ink-body sm:mt-4 sm:block">
              Точна діагностика у {CLINIC_UK.city}і для всієї родини.
            </p>

            <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:mt-10 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              <PillLink href="/doctors" variant="dark" size="lg" className="w-full sm:w-auto">
                Наша команда
              </PillLink>
              <Link
                href="#reviews"
                className="group inline-flex h-[48px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-border-subtle bg-white px-5 text-[0.9rem] font-medium text-ink shadow-[0_1px_2px_rgba(11,12,15,0.04)] transition-[color,background-color,border-color,box-shadow,transform] duration-200 hover:border-brand/35 hover:bg-brand-soft/45 hover:text-brand active:scale-[0.97] sm:h-auto sm:w-auto sm:py-3.5 sm:pl-6 sm:pr-5 sm:text-[0.95rem]"
              >
                <span>Читати відгуки</span>
                <span
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink transition-colors duration-300 group-hover:bg-brand group-hover:text-white"
                  aria-hidden="true"
                >
                  <span className="relative flex h-3.5 w-3.5 items-center justify-center overflow-hidden">
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[150%]" />
                    <ArrowRight className="absolute h-3.5 w-3.5 -translate-x-[150%] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0" />
                  </span>
                </span>
              </Link>
            </div>
          </ScrollReveal>
        </section>

        {/* Slide 4: Blue Interactive Clinic Directions Showcase gliding over Trust */}
        <div className="relative z-10">
          <ClinicDirectionsShowcase
            doctors={localizedDoctors}
            directionImages={siteMedia.directionImages}
          />
        </div>
      </div>

      {/* Slide 5: Featured Doctors / Team — rises smoothly as a rounded sheet over the blue end */}
      <section
        id="team"
        className="relative z-20 -mt-8 rounded-t-[2rem] bg-white pb-14 pt-16 shadow-[0_-22px_56px_-26px_rgba(5,22,63,0.22)] sm:-mt-10 sm:rounded-t-[2.75rem] sm:pb-16 sm:pt-20 md:py-24 lg:-mt-12 lg:rounded-t-[3.25rem]"
      >
        <ScrollReveal className="container-clinic">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-lg">
              <p className="eyebrow-dot text-brand">Команда лікарів</p>
              <h2 className="mt-2.5 text-2xl font-normal leading-[1.12] tracking-[-0.03em] text-ink sm:text-3xl">
                Провідні спеціалісти клініки.
              </h2>
              <p className="mt-2 hidden text-[0.95rem] leading-relaxed text-ink-body sm:block sm:text-base">
                Досвідчені лікарі різних спеціальностей, які працюють разом для точного діагнозу.
              </p>
            </div>
            <div className="shrink-0">
              <PillLink href="/doctors" variant="dark" size="lg" className="w-full sm:w-auto">
                Уся команда
              </PillLink>
            </div>
          </div>

          <div className="mt-8 sm:mt-10">
            <div className="-mx-5 flex gap-4 overflow-x-auto px-5 pb-2 snap-x snap-mandatory scroll-pl-5 overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
              {displayedDoctors.map((doctor, index) => (
                <ScrollReveal
                  key={doctor.id}
                  delay={index * 90}
                  className="w-[78vw] max-w-[300px] shrink-0 snap-start snap-always sm:w-auto sm:max-w-none"
                >
                  <DoctorCard doctor={doctor} locale="uk" toneIndex={index} />
                </ScrollReveal>
              ))}
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* Slide 6: Testimonials Slider with Google Maps Verification */}
      <ScrollReveal>
        <TestimonialsSlider
          reviews={approvedReviews}
          rating={clinic.rating}
          reviewCount={clinic.reviewCount}
          googleMapsUrl={clinic.messengers?.googleMapsUrl || CLINIC_UK.googleMapsUrl}
        />
      </ScrollReveal>

      {/* Slide 7: Blog Preview */}
      <section className="bg-white py-14 sm:py-16 md:py-24">
        <ScrollReveal className="container-clinic">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow-dot text-brand">Блог</p>
              <h2 className="mt-2.5 text-3xl font-normal leading-[1.1] tracking-[-0.03em] text-ink sm:text-4xl">
                Поради для здоров&apos;я.
              </h2>
            </div>
            <PillLink href="/blog" variant="outline" size="md">
              Усі статті
            </PillLink>
          </div>

          <div className="-mx-5 mt-8 flex gap-4 overflow-x-auto px-5 pb-2 snap-x snap-mandatory scroll-pl-5 overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-7 sm:overflow-visible sm:px-0 sm:pb-0 md:grid-cols-3">
            {latestBlogPosts.map((post, index) => (
              <ScrollReveal
                key={post.id || post.slug}
                delay={index * 90}
                className="flex w-[80vw] max-w-[320px] shrink-0 snap-start snap-always sm:w-auto sm:max-w-none"
              >
              <Link
                href={`/blog/${post.slug}`}
                className="group flex w-full flex-col"
              >
                <div className="overflow-hidden rounded-[22px] bg-[#f4f5f7] ring-1 ring-border-subtle/70 transition-[box-shadow,ring-color] duration-200 group-hover:ring-ink/20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.coverImageUrl}
                    alt={post.coverImageAlt || post.title}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[16/10.5] w-full object-cover"
                  />
                </div>

                <div className="mt-4 flex items-center gap-2.5 text-xs">
                  <span className="rounded-full bg-[#e6efff] px-3 py-1 font-medium text-brand">
                    {post.category}
                  </span>
                  <span className="text-ink-muted">{post.readTime}</span>
                </div>

                <h3 className="mt-3 text-lg font-normal leading-snug tracking-[-0.015em] text-ink transition-colors duration-200 group-hover:text-brand">
                  {post.title}
                </h3>

                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-muted">
                  {post.excerpt}
                </p>

                <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e6efff] text-[10px] font-semibold text-brand">
                      {getInitials(post.authorName)}
                    </span>
                    <span className="truncate text-xs font-semibold text-ink">
                      {post.authorName}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-ink-muted">
                    {formatBlogDateUk(post.publishedAt)}
                  </span>
                </div>
              </Link>
              </ScrollReveal>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* Slide 8: Clean Split Blue CTA Banner (matches reference screenshot) */}
      <ScrollReveal>
        <CtaBanner
          eyebrow="Запис на візит"
          title="Готові подбати про своє здоров'я?"
          description="Оберіть зручний час онлайн або зв'яжіться з нашою командою."
          primaryLabel="Записатись на прийом"
          primaryHref="#booking"
          secondaryLabel="Контакти"
          secondaryHref="/contact"
          imageUrl={siteMedia.homeCta}
          imageAlt="Сучасний кабінет медичного центру ВенОм"
        />
      </ScrollReveal>

      {/* Slide 9: Dark Navy FAQ Section */}
      <section className="bg-[#040f2e] py-16 text-white md:py-24">
        <div className="container-clinic grid gap-10 lg:grid-cols-12 lg:gap-16">
          <ScrollReveal className="lg:col-span-5">
            <p className="eyebrow-dot text-white/75">FAQ</p>
            <h2 className="mt-3 text-3xl font-normal leading-[1.06] tracking-[-0.03em] sm:text-5xl">
              Часті
              <br />
              запитання.
            </h2>
            <p className="mt-3 hidden max-w-xs text-[0.95rem] leading-relaxed text-white/65 sm:mt-4 sm:block">
              Залишилися питання? Наша команда радо допоможе.
            </p>
            <div className="mt-8">
              <PillLink href="/contact" variant="light" size="lg">
                Запитати команду
              </PillLink>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={100} className="lg:col-span-7">
            <FaqAccordion items={HOME_FAQS_UK} variant="dark" defaultOpenIndex={-1} />
          </ScrollReveal>
        </div>
      </section>
    </PublicChrome>
  );
}
