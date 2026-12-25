import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
import { ServiceIcon } from "@/components/services/ServiceIcon";
import type { LocalizedService } from "@/lib/home-uk";

type ServiceCardProps = {
  service: LocalizedService;
  categoryLabel: string;
  imageUrl: string;
};

export function ServiceCard({ service, categoryLabel, imageUrl }: ServiceCardProps) {
  return (
    <Link
      href={`/services/${service.slug}`}
      className="group card-contour flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-border-subtle bg-surface-subtle p-4 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:p-5"
    >
      <div>
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-[#0a1a3a]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={service.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-ink backdrop-blur-sm">
            {categoryLabel}
          </span>
        </div>

        {service.icon !== "none" || service.durationMin ? (
          <div
            className={`mt-4 flex items-center gap-2 ${
              service.icon !== "none" ? "justify-between" : "justify-end"
            }`}
          >
            {service.icon !== "none" ? (
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <ServiceIcon name={service.icon} className="h-4 w-4" />
              </span>
            ) : null}
            {service.durationMin ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {service.durationMin} хв
              </span>
            ) : null}
          </div>
        ) : null}

        <h3 className="mt-3 text-lg font-medium leading-snug text-ink transition-colors group-hover:text-brand">
          {service.title}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-body">{service.note}</p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-3.5">
        <span className="text-xs font-medium text-ink-muted">{service.priceLabel}</span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand group-hover:underline">
          Детальніше
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
