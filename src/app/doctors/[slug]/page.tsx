import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Award, GraduationCap, Stethoscope } from "lucide-react";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { CertificateGallery } from "@/components/doctors/CertificateLightbox";
import { DoctorCard } from "@/components/doctors/DoctorCard";
import { CtaBanner } from "@/components/sections/CtaBanner";
import { PillLink } from "@/components/ui/PillButton";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { getRepository } from "@/lib/db";
import { resolveSiteMedia } from "@/lib/site-media";
import { formatExperienceUk, getInitials } from "@/lib/utils";
import {
  buildBreadcrumbJsonLd,
  buildPhysicianJsonLd,
  resolveCanonicalBase,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

function pluralizeCertsUk(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "сертифікат";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "сертифікати";
  return "сертифікатів";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const doctor = await getRepository().getDoctorBySlug(slug);
  if (!doctor) {
    return { title: "Спеціаліста не знайдено" };
  }
  const description = `${doctor.fullName} — ${doctor.shortRole} у медичному центрі «ВенОм», Дрогобич. ${doctor.focus}`;
  return {
    title: `${doctor.fullName} — ${doctor.shortRole}`,
    description,
    alternates: { canonical: `/doctors/${doctor.slug}` },
    openGraph: {
      title: `${doctor.fullName} | Медичний центр «ВенОм»`,
      description,
      url: `/doctors/${doctor.slug}`,
      type: "profile",
      ...(doctor.portraitUrl ? { images: [{ url: doctor.portraitUrl }] } : {}),
    },
  };
}

export default async function DoctorProfilePage({ params }: Props) {
  const { slug } = await params;
  const repo = getRepository();
  const [doctor, allDoctors, clinic] = await Promise.all([
    repo.getDoctorBySlug(slug),
    repo.listDoctors(),
    repo.getClinic(),
  ]);

  if (!doctor || !doctor.active) {
    notFound();
  }

  const siteMedia = resolveSiteMedia(clinic.siteMedia);

  const sameSpecialty = allDoctors.filter(
    (d) => d.id !== doctor.id && d.specialtyBadge === doctor.specialtyBadge
  );
  const othersFallback = allDoctors.filter(
    (d) => d.id !== doctor.id && d.specialtyBadge !== doctor.specialtyBadge
  );
  const otherDoctors = [...sameSpecialty, ...othersFallback].slice(0, 3);

  const publicCertificates = doctor.certificates.filter((c) => c.isPublic !== false);
  const baseUrl = resolveCanonicalBase(clinic.seoCanonicalBase);
  const physicianJsonLd = buildPhysicianJsonLd(doctor, clinic, baseUrl);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Головна", path: "/" },
      { name: "Лікарі", path: "/doctors" },
      { name: doctor.fullName, path: `/doctors/${doctor.slug}` },
    ],
    baseUrl
  );

  return (
    <PublicChrome locale="uk">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(physicianJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {/* Profile Header */}
      <section className="py-12 md:py-16 lg:py-20">
        <div className="container-clinic grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="animate-hero-up lg:col-span-5">
            <div className="relative aspect-[3/3.55] overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-soft via-surface-muted to-[#e8edf5]">
              {doctor.portraitUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={doctor.portraitUrl}
                  alt={doctor.fullName}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="relative flex h-full flex-col items-center justify-center p-8 text-center">
                  <div
                    className="pointer-events-none absolute h-52 w-52 rounded-full border border-white/65"
                    aria-hidden="true"
                  />
                  <div
                    className="pointer-events-none absolute h-72 w-72 rounded-full border border-white/35"
                    aria-hidden="true"
                  />
                  <span className="relative inline-flex h-28 w-28 items-center justify-center rounded-full bg-white text-4xl font-medium text-brand shadow-sm ring-4 ring-white/60">
                    {getInitials(doctor.fullName)}
                  </span>
                </div>
              )}

              {doctor.experienceYears !== null ? (
                <span className="absolute right-4 top-4 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-medium text-ink shadow-xs backdrop-blur-sm">
                  {formatExperienceUk(doctor.experienceYears)}
                </span>
              ) : null}
            </div>
          </div>

          <div className="lg:col-span-7">
            <span className="animate-hero-up inline-flex items-center rounded-full bg-brand-soft px-3.5 py-1 text-xs font-semibold text-brand">
              {doctor.specialtyBadge}
            </span>

            <h1 className="animate-hero-up-delay-1 mt-4 text-3xl font-normal leading-[1.06] tracking-[-0.035em] text-ink sm:text-5xl">
              {doctor.fullName}
            </h1>

            <p className="animate-hero-up-delay-2 mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-base">
              <span className="font-medium text-brand">{doctor.shortRole}</span>
              {doctor.experienceYears !== null ? (
                <>
                  <span className="text-ink-placeholder">•</span>
                  <span className="text-ink-muted">
                    Досвід {formatExperienceUk(doctor.experienceYears)}
                  </span>
                </>
              ) : null}
            </p>

            <p className="animate-hero-up-delay-2 mt-5 max-w-xl text-base leading-relaxed text-ink-body">
              {doctor.focus}
            </p>

            <div className="animate-hero-up-delay-3 mt-7 flex flex-wrap items-center gap-3">
              <PillLink
                href="/contact"
                variant="primary"
                size="lg"
                dot={false}
              >
                Записатись на прийом
              </PillLink>
              <PillLink href="/doctors" variant="text" size="lg" dot={false}>
                Усі спеціалісти
              </PillLink>
            </div>

            <div className="animate-hero-up-delay-4 mt-10 border-t border-border-subtle pt-8">
              <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-brand">
                Про спеціаліста
              </h2>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-body">
                {doctor.bio || "Інформація про спеціаліста оновлюється."}
              </p>

              <div className="mt-6 rounded-2xl border border-border-subtle bg-surface-subtle p-5">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
                  <GraduationCap className="h-4 w-4 text-brand" aria-hidden="true" />
                  Освіта та підготовка
                </p>
                <p className="mt-2 text-sm leading-relaxed text-ink">
                  {doctor.education?.trim() ||
                    `Вища медична освіта, інтернатура та спеціалізація за напрямом «${doctor.specialtyBadge}». Регулярне підвищення кваліфікації та участь у фахових конференціях.`}
                </p>
              </div>

              <div className="mt-6 flex items-center gap-3 rounded-2xl border border-border-subtle bg-white px-4 py-3 text-sm">
                <Stethoscope className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <span className="truncate font-medium text-ink">{doctor.shortRole}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Credentials & Certificates with Lightbox */}
      <section
        id="certificates"
        className="border-t border-border-subtle bg-surface-subtle py-16 md:py-20"
      >
        <ScrollReveal className="container-clinic">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow-dot text-brand">Кваліфікація</p>
              <h2 className="mt-2 text-2xl font-normal tracking-[-0.03em] text-ink sm:text-3xl">
                Сертифікати та дипломи.
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted">
              <Award className="h-4 w-4 text-brand" aria-hidden="true" />
              {publicCertificates.length} {pluralizeCertsUk(publicCertificates.length)}
            </span>
          </div>

          <div className="mt-8">
            <CertificateGallery
              doctorName={doctor.fullName}
              certificates={publicCertificates}
              locale="uk"
            />
          </div>
        </ScrollReveal>
      </section>

      {/* More Specialists */}
      {otherDoctors.length > 0 ? (
        <section className="py-16 md:py-20">
          <ScrollReveal className="container-clinic">
            <h2 className="text-2xl font-normal tracking-[-0.03em] text-ink sm:text-3xl">
              Інші спеціалісти команди.
            </h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
              {otherDoctors.map((other, idx) => (
                <ScrollReveal key={other.id} delay={idx * 75}>
                  <DoctorCard doctor={other} locale="uk" toneIndex={idx} />
                </ScrollReveal>
              ))}
            </div>
          </ScrollReveal>
        </section>
      ) : null}

      <ScrollReveal>
        <CtaBanner
          eyebrow="Запис на візит"
          title="Запишіться до потрібного спеціаліста."
          description="Точна діагностика та турботлива команда ВенОм у Дрогобичі."
          primaryHref="/contact"
          primaryLabel="Записатись на прийом"
          secondaryHref="/contact"
          secondaryLabel="Контакти"
          imageUrl={siteMedia.doctorProfileCta}
          imageAlt="Кабінет ультразвукової діагностики медичного центру ВенОм"
          imageClassName="object-center"
        />
      </ScrollReveal>
    </PublicChrome>
  );
}
