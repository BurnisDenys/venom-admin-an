"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { MedicalDirectionIcon } from "@/components/services/MedicalDirectionIcon";
import { PillLink } from "@/components/ui/PillButton";
import type { Doctor } from "@/lib/types";
import { CLINIC_DIRECTIONS } from "@/lib/directions";
import { cn } from "@/lib/utils";

function DirectionIcon({ slug, className }: { slug: string; className?: string }) {
  return <MedicalDirectionIcon slug={slug} className={className} />;
}

type DirectionGroup = {
  slug: string;
  badge: string;
  title: string;
  description: string;
  nicheImage: string;
  order: number;
};

export function ClinicDirectionsShowcase({
  directionImages,
}: {
  doctors?: Doctor[];
  directionImages?: Record<string, string>;
}) {
  const directions = useMemo<DirectionGroup[]>(() => {
    return CLINIC_DIRECTIONS.map((meta) => ({
      slug: meta.slug,
      badge: meta.badge,
      title: meta.title,
      description: meta.shortDescription,
      nicheImage: directionImages?.[meta.slug]?.trim() || meta.image,
      order: meta.order,
    }));
  }, [directionImages]);

  const [scrollIndex, setScrollIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [parallaxOffset, setParallaxOffset] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const rowRefs = useRef<Array<HTMLAnchorElement | null>>([]);

  const activeIndex = hoveredIndex ?? scrollIndex;

  // Scroll-reactive focus on desktop so the side photo card tracks the reader naturally
  useEffect(() => {
    if (!directions.length) return;
    let rafId = 0;

    const updateActiveFromScroll = () => {
      rafId = 0;
      if (window.innerWidth < 1024) return;
      const nodes = rowRefs.current;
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

      setScrollIndex((prev) => (prev === closestIdx ? prev : closestIdx));

      // Subtle GPU-composited parallax for the section glow & sticky preview image
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const sectionEl = sectionRef.current;
      if (!prefersReduced && sectionEl) {
        const rect = sectionEl.getBoundingClientRect();
        const total = rect.height + window.innerHeight;
        if (total > 0) {
          const progress = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / total));
          setParallaxOffset((progress - 0.5) * 32);
        }
      } else {
        setParallaxOffset(0);
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateActiveFromScroll);
      }
    };

    updateActiveFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [directions.length]);

  if (directions.length === 0) return null;

  const active = directions[activeIndex] ?? directions[0];
  const activeDirectionHref = `/directions/${active.slug}`;

  return (
    <section
      ref={sectionRef}
      id="directions"
      className="relative overflow-x-clip bg-brand py-14 text-white sm:py-20 lg:py-24"
    >
      {/* Subtle atmospheric glow with gentle scroll parallax */}
      <div
        aria-hidden="true"
        style={{ transform: `translate3d(0, ${parallaxOffset * 0.9}px, 0)` }}
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_88%_12%,rgba(255,255,255,0.14),transparent_60%)] will-change-transform"
      />
      {/* Preserve #services anchor target */}
      <span id="services" className="sr-only" aria-hidden="true" />

      <div className="container-clinic relative">
        {/* Section Header */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <h2 className="text-[1.95rem] font-normal leading-[1.08] tracking-[-0.03em] text-white sm:text-4xl lg:text-[3.1rem]">
              Напрямки клініки.
            </h2>
            <p className="mt-2.5 max-w-lg text-[0.9rem] leading-relaxed text-white/80 sm:mt-3.5 sm:text-base">
              Оберіть потрібний медичний напрямок, щоб переглянути деталі, послуги та спеціалістів.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <PillLink href="/services" variant="light" size="lg" className="w-full sm:w-auto">
              Усі послуги та ціни
            </PillLink>
          </div>
        </div>

        {/* Mobile & Tablet: Clean text + divider list matching mobile design */}
        <div className="mt-7 border-t border-white/20 lg:hidden">
          {directions.map((dir) => (
            <Link
              key={dir.badge}
              href={`/directions/${dir.slug}`}
              className="group flex items-center justify-between gap-3 border-b border-white/20 py-4 transition-colors duration-200 active:bg-white/8 focus-visible:outline-white"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-white/90 transition-colors duration-200 group-hover:text-white">
                  <DirectionIcon slug={dir.slug} className="h-6 w-6" />
                </span>
                <span className="font-display text-[0.95rem] font-medium uppercase leading-snug tracking-[0.02em] text-white">
                  {dir.title}
                </span>
              </div>

              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/30 text-white/85 transition-colors duration-200 group-hover:border-white group-hover:bg-white group-hover:text-brand">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>

        {/* Desktop: Clean Split (Left Directions List + Right Sticky Photo Preview) */}
        <div className="mt-12 hidden lg:grid lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Left Column: Minimal Directions List */}
          <div className="border-t border-white/20 lg:col-span-7">
            {directions.map((dir, index) => {
              const isDesktopActive = index === activeIndex;
              const directionHref = `/directions/${dir.slug}`;

              return (
                <Link
                  key={dir.badge}
                  ref={(el) => {
                    rowRefs.current[index] = el;
                  }}
                  href={directionHref}
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onFocus={() => setHoveredIndex(index)}
                  onBlur={() => setHoveredIndex(null)}
                  className="group flex items-center justify-between gap-4 border-b border-white/20 py-4.5 transition-colors duration-200 focus-visible:outline-white"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <span
                      className={cn(
                        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-200",
                        isDesktopActive
                          ? "bg-white text-brand shadow-sm"
                          : "bg-white/12 text-white/85 group-hover:bg-white/20 group-hover:text-white"
                      )}
                    >
                      <DirectionIcon slug={dir.slug} className="h-5 w-5" />
                    </span>

                    <span
                      className={cn(
                        "font-display text-[1.15rem] font-medium tracking-[-0.01em] transition-colors duration-200",
                        isDesktopActive ? "text-white" : "text-white/75 group-hover:text-white"
                      )}
                    >
                      {dir.title}
                    </span>
                  </div>

                  <span
                    className={cn(
                      "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors duration-200",
                      isDesktopActive
                        ? "border-white bg-white text-brand shadow-sm"
                        : "border-white/25 bg-transparent text-white/80 group-hover:border-white/60 group-hover:bg-white/15 group-hover:text-white"
                    )}
                  >
                    {isDesktopActive ? (
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Right Column: Sticky Side Photo & Direction Preview Card */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <Link
              href={activeDirectionHref}
              className="group/card block overflow-hidden rounded-[1.75rem] bg-white/10 p-4 backdrop-blur-md shadow-[0_24px_60px_-20px_rgba(5,22,63,0.42)] transition-colors duration-300 hover:bg-white/[0.14] focus-visible:outline-white"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-[#05163f]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={active.nicheImage}
                  src={active.nicheImage}
                  alt={active.title}
                  loading="lazy"
                  decoding="async"
                  style={{
                    transform: `translate3d(0, ${parallaxOffset * 0.55}px, 0) scale(1.06)`,
                  }}
                  className="h-full w-full object-cover object-center will-change-transform"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05163f]/75 via-transparent to-transparent" />

                <div className="absolute inset-x-3.5 bottom-3.5 flex items-end justify-between gap-2">
                  <span className="rounded-full bg-[#05163f]/75 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                    {active.badge}
                  </span>
                </div>
              </div>

              <div className="mt-4 px-1 pb-1">
                <h3 className="text-xl font-medium tracking-[-0.02em] text-white">
                  {active.title}
                </h3>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/80">
                  {active.description}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3.5">
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-white">
                    <span>Переглянути напрямок</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover/card:translate-x-1" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
