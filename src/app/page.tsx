import type { Metadata } from "next";
import Link from "next/link";
import { Check, Clock, Star } from "lucide-react";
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

  const heroStats = [
    { value: `${clinic.rating}/5`, label: "Рейтинг Google" },
    { value: `${clinic.reviewCount}+`, label: "Відгуків" },
    { value: String(doctors.length), label: "Спеціалістів" },
    { value: String(services.length), label: "Видів обстежень" },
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
            <span className="animate-hero-up inline-flex items-center rounded-full bg-white/15 px-3.5 py-1.5 font-mono text-[11px] font-bold tracking-wider uppercase text-white backdrop-blur-md">
              {clinic.shortName} · {CLINIC_UK.city}
            </span>

            <h1 className="animate-hero-up-delay-1 mt-4 text-[2.05rem] font-normal leading-[1.08] tracking-[-0.035em] sm:mt-5 sm:text-5xl lg:text-[4.15rem]">
              Точна діагностика
              <br />
              починається зі
              <br />
              спокійної турботи.
            </h1>

            <p className="animate-hero-up-delay-1 mt-3 max-w-md text-[0.9rem] leading-relaxed text-white/90 sm:mt-5 sm:text-base">
              УЗД судин і серця, кардіологія та консультація <span className="hidden sm:inline">вузьких спеціалістів</span> одразу після обстеження.
            </p>

            <div className="animate-hero-up-delay-2 mt-5 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <PillLink href="#booking" variant="light" size="lg" className="w-full sm:w-auto">
                Записатись на прийом
              </PillLink>
              <PillLink
                href="#services"
                variant="ghost-light"
                size="lg"
                className="w-full border-white/30 bg-[#0b1b3a]/40 hover:bg-[#0b1b3a]/60 sm:w-auto"
              >
                Наші послуги
              </PillLink>
            </div>
          </div>

          {/* Slim frosted-glass bottom stat bar */}
          <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-md sm:mt-8 sm:grid-cols-4 sm:gap-6 sm:px-7 sm:py-4">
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
        <ScrollReveal className="container-clinic grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-16">
          <div className="lg:col-span-5">
            <p className="eyebrow-dot text-brand">Онлайн-запис</p>
            <h2 className="mt-3 text-3xl font-normal leading-[1.08] tracking-[-0.03em] text-ink sm:text-[2.75rem]">
              Подбаймо про ваше
              <br className="hidden sm:block" /> здоров&apos;я разом.
            </h2>
            <p className="mt-3 hidden max-w-sm text-[0.95rem] leading-relaxed text-ink-body sm:mt-4 sm:block">
              Оберіть послугу та зручну дату — про решту подбаємо ми.
            </p>

            <ul className="mt-5 space-y-2.5 sm:mt-7 sm:space-y-3">
              {CLINIC_UK.highlights.map((item) => (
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

            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-border-subtle bg-surface-subtle px-4 py-3.5 sm:mt-6">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="text-xs leading-relaxed sm:text-sm">
                <p className="font-semibold text-ink">Години роботи</p>
                <p className="mt-0.5 text-ink-body">
                  {CLINIC_UK.hoursShort} · <span className="text-ink-muted">Нд — вихідний</span>
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <BookingForm
              services={localizedServices}
              doctors={localizedDoctors}
              source="home_form"
              locale="uk"
              showDoctorSelect={false}
            />
          </div>
        </ScrollReveal>
      </section>

      {/* Slide 3: Trust Section — clean airy hierarchy */}
      <section className="border-t border-border-subtle/70 bg-white py-16 md:py-24">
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

          <p className="eyebrow-dot mt-5 text-brand">Перевірена турбота</p>
          <h2 className="mt-2.5 max-w-2xl text-3xl font-normal leading-[1.08] tracking-[-0.03em] text-ink sm:text-5xl">
            Нам довіряють пацієнти,
            <br />
            нас цінують за турботу.
          </h2>
          <p className="mt-3 hidden max-w-md text-[0.95rem] leading-relaxed text-ink-body sm:mt-4 sm:block">
            Точна діагностика у {CLINIC_UK.city}і для всієї родини.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <PillLink href="/doctors" variant="dark" size="lg">
              Наша команда
            </PillLink>
            <PillLink href="#reviews" variant="outline" size="lg">
              Читати відгуки
            </PillLink>
          </div>
        </ScrollReveal>
      </section>

      {/* Slide 4: Blue Interactive Clinic Directions Showcase with Side Sticky Photo */}
      <ClinicDirectionsShowcase
        doctors={localizedDoctors}
        directionImages={siteMedia.directionImages}
      />

      {/* Slide 5: Featured Doctors / Team */}
      <section id="team" className="bg-white py-14 sm:py-16 md:py-24">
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
                <div
                  key={doctor.id}
                  className="w-[78vw] max-w-[300px] shrink-0 snap-start snap-always sm:w-auto sm:max-w-none"
                >
                  <DoctorCard doctor={doctor} locale="uk" toneIndex={index} />
                </div>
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
            {latestBlogPosts.map((post) => (
              <Link
                key={post.id || post.slug}
                href={`/blog/${post.slug}`}
                className="group flex w-[80vw] max-w-[320px] shrink-0 snap-start snap-always flex-col sm:w-auto sm:max-w-none"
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
        <ScrollReveal className="container-clinic grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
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
          </div>

          <div className="lg:col-span-7">
            <FaqAccordion items={HOME_FAQS_UK} variant="dark" defaultOpenIndex={-1} />
          </div>
        </ScrollReveal>
      </section>
    </PublicChrome>
  );
}
