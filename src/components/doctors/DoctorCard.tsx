import Link from "next/link";
import { Award } from "lucide-react";
import type { Doctor } from "@/lib/types";
import { cn, formatExperienceUk, getInitials } from "@/lib/utils";

const PLACEHOLDER_TONES = [
  "from-[#f2f4f7] via-[#eaeef3] to-[#dfe5ed]",
  "from-[#f3efe8] via-[#e9e3d8] to-[#ddd4c5]",
  "from-[#edf3ff] via-[#e2ecfc] to-[#d6e4fa]",
  "from-[#eef2f0] via-[#e4ebe7] to-[#d8e2dc]",
  "from-[#f1eff7] via-[#e7e3f2] to-[#dcd6eb]",
  "from-[#eef5f8] via-[#e2edf2] to-[#d5e3ea]",
];

export function DoctorCard({
  doctor,
  locale = "en",
  toneIndex = 0,
}: {
  doctor: Doctor;
  locale?: "en" | "uk";
  toneIndex?: number;
}) {
  const isUk = locale === "uk";
  const toneClass = PLACEHOLDER_TONES[toneIndex % PLACEHOLDER_TONES.length];
  const portraitUrl = doctor.portraitUrl?.trim() ? doctor.portraitUrl.trim() : null;

  const experienceLabel =
    doctor.experienceYears !== null
      ? isUk
        ? formatExperienceUk(doctor.experienceYears)
        : `${doctor.experienceYears} Years`
      : null;

  return (
    <Link
      href={`/doctors/${doctor.slug}`}
      className="group block transition-transform duration-150 md:active:scale-[0.985] focus-visible:outline-none"
    >
      <div
        className={cn(
          "relative aspect-[3/3.55] overflow-hidden rounded-[1.75rem] bg-gradient-to-br ring-1 ring-border-subtle/70 transition-[box-shadow,ring-color] duration-200 ease-out group-hover:ring-ink/20 group-hover:shadow-[0_10px_24px_-16px_rgba(5,22,63,0.14)] group-focus-visible:ring-2 group-focus-visible:ring-brand group-focus-visible:ring-offset-2",
          toneClass
        )}
      >
        {portraitUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={portraitUrl}
            alt={doctor.fullName}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <div className="relative flex h-full flex-col items-center justify-center p-6 text-center">
            <div
              className="pointer-events-none absolute h-44 w-44 rounded-full border border-white/65 sm:h-52 sm:w-52"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute h-64 w-64 rounded-full border border-white/35 sm:h-72 sm:w-72"
              aria-hidden="true"
            />
            <span className="relative inline-flex h-24 w-24 items-center justify-center rounded-full bg-white/95 text-[1.75rem] font-medium tracking-tight text-brand shadow-[0_14px_34px_-12px_rgba(11,99,246,0.24)] ring-4 ring-white/65">
              {getInitials(doctor.fullName)}
            </span>
          </div>
        )}

        {/* Top-right experience badge matching reference screenshot */}
        {experienceLabel ? (
          <span className="absolute right-4 top-4 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-medium text-ink shadow-xs backdrop-blur-sm">
            {experienceLabel}
          </span>
        ) : null}

        {/* Bottom-left frosted specialty pill matching reference screenshot */}
        <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#111827]/50 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md">
            {doctor.specialtyBadge}
          </span>
          {doctor.certificates.filter((c) => c.isPublic !== false).length > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-ink shadow-xs">
              <Award className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              {doctor.certificates.filter((c) => c.isPublic !== false).length}
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-4 px-0.5">
        <h3 className="text-[1.125rem] font-medium leading-snug tracking-[-0.02em] text-ink transition-colors duration-200 group-hover:text-brand">
          {doctor.fullName}
        </h3>
        <p className="mt-0.5 text-sm text-ink-muted">{doctor.shortRole}</p>
      </div>
    </Link>
  );
}
