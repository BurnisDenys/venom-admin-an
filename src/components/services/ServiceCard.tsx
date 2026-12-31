import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
import { ServiceIcon } from "@/components/services/ServiceIcon";
import type { LocalizedService } from "@/lib/home-uk";

type ServiceCardProps = {
  service: LocalizedService;
  categoryLabel: string;
  imageUrl?: string;
};

export function ServiceCard({ service, categoryLabel }: ServiceCardProps) {
  return (
    <Link
      href={`/services/${service.slug}`}
      className="group flex h-full flex-col justify-between rounded-3xl border border-border-subtle bg-white p-5 transition-colors duration-200 hover:border-brand/35 hover:bg-surface-subtle/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:p-6"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-surface-subtle px-3 py-1 text-[11px] font-medium text-ink-secondary transition-colors group-hover:bg-brand-soft group-hover:text-brand">
            {categoryLabel}
          </span>
          {service.durationMin ? (
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-ink-muted">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {service.durationMin} хв
            </span>
          ) : null}
        </div>

        <div className="mt-4 flex items-start gap-3">
          {service.icon !== "none" ? (
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand transition-colors group-hover:bg-brand group-hover:text-white">
              <ServiceIcon name={service.icon} className="h-4 w-4" />
            </span>
          ) : null}
          <h3 className="text-lg font-medium leading-snug text-ink transition-colors group-hover:text-brand">
            {service.title}
          </h3>
        </div>

        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-ink-body">{service.note}</p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-3.5">
        <span className="text-sm font-semibold text-ink tabular-nums">{service.priceLabel}</span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
          Детальніше
          <ArrowUpRight
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}
