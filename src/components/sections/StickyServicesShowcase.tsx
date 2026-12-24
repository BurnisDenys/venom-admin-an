"use client";

import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PillLink } from "@/components/ui/PillButton";
import type { LocalizedService } from "@/lib/home-uk";
import { cn } from "@/lib/utils";

type StickyServicesShowcaseProps = {
  services: LocalizedService[];
};

export function StickyServicesShowcase({ services }: StickyServicesShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);

  const displayIndex = hoveredIndex ?? activeIndex;

  // Accurate viewport-center tracking using rAF-throttled passive scroll listener
  useEffect(() => {
    let rafId = 0;

    const updateActive = () => {
      rafId = 0;
      const nodes = itemRefs.current;
      if (!nodes.length) return;
      const anchorY = window.innerHeight * 0.44;
      let closestIdx = 0;
      let minDist = Number.POSITIVE_INFINITY;

      for (let i = 0; i < nodes.length; i += 1) {
        const el = nodes[i];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const centerY = rect.top + rect.height / 2;
        const dist = Math.abs(centerY - anchorY);
        if (dist < minDist) {
          minDist = dist;
          closestIdx = i;
        }
      }

      setActiveIndex((prev) => (prev === closestIdx ? prev : closestIdx));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateActive);
      }
    };

    updateActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [services.length]);

  return (
    <section id="services" className="bg-brand py-12 text-white sm:py-20 lg:py-24">
      <div className="container-clinic grid gap-7 sm:gap-10 lg:grid-cols-12 lg:items-start lg:gap-16">
        {/* Sticky left column */}
        <div className="lg:sticky lg:top-28 lg:col-span-5">
          <p className="eyebrow-dot text-white/85">Наші послуги</p>
          <h2 className="mt-3 text-[1.85rem] font-normal leading-[1.08] tracking-[-0.03em] sm:mt-4 sm:text-4xl lg:text-[3.1rem]">
            Точна діагностика
            <br />
            для кожного.
          </h2>
          <p className="mt-2.5 max-w-sm text-[0.875rem] leading-relaxed text-white/80 sm:mt-4 sm:text-[0.95rem]">
            Натисніть на послугу, щоб переглянути детальний опис обстеження та записатися.
          </p>

          <div className="mt-5 sm:mt-8">
            <PillLink href="/services" variant="light" size="lg" className="w-full sm:w-auto">
              Усі послуги
            </PillLink>
          </div>
        </div>

        {/* Scrolling list: each item links to /services/[slug] */}
        <div className="divide-y divide-white/25 lg:col-span-7">
          {services.map((service, index) => {
            const isActive = index === displayIndex;
            return (
              <Link
                key={service.id}
                href={`/services/${service.slug}`}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                onFocus={() => setHoveredIndex(index)}
                onBlur={() => setHoveredIndex(null)}
                className="group flex w-full items-center justify-between gap-3 py-3.5 text-left transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] first:pt-0 last:pb-0 sm:py-6 lg:py-7 focus-visible:outline-white"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center">
                    {/* Desktop left arrow appearing on hover or scroll-active */}
                    <span
                      className={cn(
                        "hidden lg:inline-flex shrink-0 items-center overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        isActive
                          ? "mr-3 w-7 translate-x-0 opacity-100"
                          : "mr-0 w-0 -translate-x-2 opacity-0 group-hover:mr-3 group-hover:w-7 group-hover:translate-x-0 group-hover:opacity-100"
                      )}
                      aria-hidden="true"
                    >
                      <ArrowRight className="h-6 w-6 text-white" />
                    </span>

                    <h3
                      className={cn(
                        "text-[1.25rem] font-normal leading-[1.2] tracking-[-0.025em] transition-all duration-300 sm:text-[1.85rem] lg:text-[2.35rem]",
                        isActive
                          ? "lg:translate-x-1 text-white"
                          : "text-white/65 group-hover:text-white lg:text-white/55 lg:group-hover:translate-x-1"
                      )}
                    >
                      {service.title}
                    </h3>
                  </div>

                  <p
                    className={cn(
                      "mt-1 line-clamp-2 max-w-xl text-[0.8125rem] leading-relaxed transition-colors duration-300 sm:mt-1.5 sm:line-clamp-none sm:text-[0.9375rem]",
                      isActive ? "text-white/90" : "text-white/60 group-hover:text-white/85"
                    )}
                  >
                    {service.note}
                  </p>
                </div>

                {/* Mobile & tablet subtle chevron indicator */}
                <ChevronRight
                  className={cn(
                    "h-5 w-5 shrink-0 transition-transform duration-200 lg:hidden",
                    isActive ? "translate-x-0.5 text-white" : "text-white/55"
                  )}
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
