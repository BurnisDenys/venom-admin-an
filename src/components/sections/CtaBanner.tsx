import { PillLink } from "@/components/ui/PillButton";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { cn } from "@/lib/utils";

type CtaBannerProps = {
  eyebrow?: string;
  title: string;
  description: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  imageUrl?: string;
  imageAlt?: string;
  imageClassName?: string;
  className?: string;
};

export function CtaBanner({
  eyebrow = "Book Your Visit",
  title,
  description,
  primaryLabel = "Book an Appointment",
  primaryHref = "/contact",
  secondaryLabel = "Contact Us",
  secondaryHref = "/contact",
  imageUrl = "/images/clinic-interior.jpg",
  imageAlt = "VenOM Medical Center interior",
  imageClassName = "",
  className = "",
}: CtaBannerProps) {
  return (
    <section className={cn("py-14 md:py-20", className)}>
      <div className="container-clinic">
        <div className="grid items-center gap-8 rounded-[1.75rem] bg-brand p-5 text-white shadow-[0_24px_60px_-28px_rgba(11,99,246,0.45)] sm:rounded-[2rem] sm:p-9 lg:grid-cols-12 lg:gap-10 lg:p-12">
          {/* Left copy + pills */}
          <div className="lg:col-span-6 lg:pr-4">
            <p className="eyebrow-dot text-white/90">{eyebrow}</p>
            <h2 className="mt-4 text-3xl font-normal leading-[1.08] tracking-[-0.03em] sm:text-4xl lg:text-[2.95rem]">
              {title}
            </h2>
            <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed text-white/85 sm:text-base">
              {description}
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
              <PillLink href={primaryHref} variant="light" size="lg" arrow className="w-full sm:w-auto">
                {primaryLabel}
              </PillLink>
              {secondaryLabel && secondaryHref ? (
                <PillLink
                  href={secondaryHref}
                  variant="ghost-light"
                  size="lg"
                  dot={false}
                  className="w-full border-white/30 bg-white/15 hover:bg-white/25 sm:w-auto"
                >
                  {secondaryLabel}
                </PillLink>
              ) : null}
            </div>
          </div>

          {/* Right rounded photograph matching reference screenshot */}
          <ScrollReveal variant="clip" delay={140} className="lg:col-span-6">
            <div className="overflow-hidden rounded-[1.25rem] bg-white/10 sm:rounded-[1.5rem]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={imageAlt}
                loading="lazy"
                decoding="async"
                className={cn(
                  "aspect-[4/3] w-full object-cover sm:aspect-[16/11]",
                  imageClassName
                )}
              />
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
