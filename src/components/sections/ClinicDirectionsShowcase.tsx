"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { MedicalDirectionIcon } from "@/components/services/MedicalDirectionIcon";
import type { Doctor } from "@/lib/types";
import { CLINIC_DIRECTIONS } from "@/lib/directions";
import { cn } from "@/lib/utils";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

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
  const [topRadius, setTopRadius] = useState(52);
  const [isPinned, setIsPinned] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  const activeIndex = hoveredIndex ?? scrollIndex;

  // Desktop sticky scroll-lock: flatten top radius as section reaches viewport top,
  // then smoothly step through each direction as the user scrolls.
  useEffect(() => {
    if (!directions.length) return;
    let rafId = 0;

    const updateFromScroll = () => {
      rafId = 0;
      const sectionEl = sectionRef.current;
      if (!sectionEl) return;

      if (window.innerWidth < 1024) {
        setTopRadius(32);
        setIsPinned(false);
        return;
      }

      const rect = sectionEl.getBoundingClientRect();
      const vh = window.innerHeight || 800;

      // Smoothly remove top border-radius as the blue sheet glides into the top edge
      const radiusRatio = Math.min(1, Math.max(0, rect.top / 220));
      const nextRadius = Math.round(radiusRatio * 52);
      setTopRadius((prev) => (prev === nextRadius ? prev : nextRadius));

      const nextPinned = rect.top <= 4 && rect.bottom >= vh - 4;
      setIsPinned((prev) => (prev === nextPinned ? prev : nextPinned));

      const scrollable = Math.max(1, rect.height - vh);
      const progress = Math.min(1, Math.max(0, -rect.top / scrollable));
      const nextIndex = Math.min(
        directions.length - 1,
        Math.floor(progress * directions.length)
      );

      setScrollIndex((prev) => (prev === nextIndex ? prev : nextIndex));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateFromScroll);
      }
    };

    updateFromScroll();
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
      className="relative overflow-x-clip lg:h-[calc(100svh+1500px)]"
    >
      {/* Preserve #services anchor target */}
      <span id="services" className="sr-only" aria-hidden="true" />

      <div
        style={{
          borderTopLeftRadius: `${topRadius}px`,
          borderTopRightRadius: `${topRadius}px`,
        }}
        className={cn(
          "relative bg-[#256ee8] pb-20 pt-16 text-white shadow-[0_-24px_64px_-20px_rgba(5,22,63,0.28)] transition-[box-shadow] duration-300 sm:pb-24 sm:pt-20 lg:sticky lg:top-0 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center lg:pb-8 lg:pt-[86px]",
          isPinned && "lg:shadow-none"
        )}
      >
        {/* Subtle atmospheric glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-t-[inherit] bg-[radial-gradient(ellipse_75%_55%_at_88%_12%,rgba(255,255,255,0.16),transparent_60%)]"
        />

        <div className="container-clinic relative">
          {/* Section Header */}
          <ScrollReveal className="max-w-2xl">
            <h2 className="text-[1.95rem] font-normal leading-[1.06] tracking-[-0.03em] text-white sm:text-4xl lg:text-[2.45rem]">
              Напрямки клініки.
            </h2>
            <p className="mt-1.5 text-[0.9rem] leading-relaxed text-white/80 lg:text-[0.9375rem]">
              Оберіть потрібний медичний напрямок, щоб переглянути деталі, послуги та спеціалістів.
            </p>
          </ScrollReveal>

          {/* Mobile & Tablet: Lightweight high-contrast list */}
          <ScrollReveal delay={80} className="mt-7 border-t border-white/25 lg:hidden">
            {directions.map((dir) => (
              <Link
                key={dir.badge}
                href={`/directions/${dir.slug}`}
                className="flex items-center justify-between gap-3.5 border-b border-white/25 py-4 transition-colors duration-150 active:bg-white/10 focus-visible:outline-white"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/18 text-white ring-1 ring-white/25">
                    <DirectionIcon slug={dir.slug} className="h-5 w-5" />
                  </span>
                  <span className="font-display text-[0.95rem] font-semibold uppercase leading-snug tracking-[0.015em] text-white">
                    {dir.title}
                  </span>
                </div>

                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/50 text-white">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </ScrollReveal>

          {/* Desktop: Smooth Pinned Split (Left Scroll-Driven List + Right Crossfade Preview) */}
          <ScrollReveal delay={100} className="mt-5 hidden lg:grid lg:grid-cols-12 lg:items-center lg:gap-10">
            {/* Left Column: Smooth Interactive Directions List — all 8 fit in viewport */}
            <div className="border-t border-white/20 lg:col-span-7">
              {directions.map((dir, index) => {
                const isDesktopActive = index === activeIndex;
                const directionHref = `/directions/${dir.slug}`;

                return (
                  <Link
                    key={dir.badge}
                    href={directionHref}
                    onMouseEnter={() => setHoveredIndex(index)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onFocus={() => setHoveredIndex(index)}
                    onBlur={() => setHoveredIndex(null)}
                    className={cn(
                      "group relative flex items-center justify-between gap-4 border-b border-white/20 px-3 py-2 transition-[background-color,transform] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-white",
                      isDesktopActive ? "rounded-xl bg-white/[0.12] border-b-transparent" : "hover:bg-white/[0.06]"
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <span
                        className={cn(
                          "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-[background-color,color,transform,box-shadow] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)]",
                          isDesktopActive
                            ? "scale-105 bg-white text-brand shadow-md"
                            : "scale-100 bg-white/12 text-white/85 group-hover:bg-white/20 group-hover:text-white"
                        )}
                      >
                        <DirectionIcon slug={dir.slug} className="h-5 w-5" />
                      </span>

                      <span
                        className={cn(
                          "font-display text-[1.05rem] font-medium tracking-[-0.01em] transition-[color,transform] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)]",
                          isDesktopActive
                            ? "translate-x-1 text-white"
                            : "translate-x-0 text-white/75 group-hover:text-white"
                        )}
                      >
                        {dir.title}
                      </span>
                    </div>

                    <span
                      className={cn(
                        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-[background-color,border-color,color,transform,box-shadow] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)]",
                        isDesktopActive
                          ? "scale-105 border-white bg-white text-brand shadow-md"
                          : "scale-100 border-white/25 bg-transparent text-white/80 group-hover:border-white/60 group-hover:bg-white/15 group-hover:text-white"
                      )}
                    >
                      <ArrowRight
                        className={cn(
                          "h-3.5 w-3.5 transition-transform duration-400 ease-[cubic-bezier(0.16,1,0.3,1)]",
                          isDesktopActive ? "rotate-0" : "-rotate-45"
                        )}
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* Right Column: Smooth Crossfade Photo & Direction Preview Card */}
            <div className="lg:col-span-5">
              <Link
                href={activeDirectionHref}
                className="group/card block overflow-hidden rounded-[1.5rem] bg-white/[0.14] p-3.5 shadow-[0_24px_60px_-20px_rgba(5,22,63,0.38)] ring-1 ring-white/15 transition-colors duration-200 hover:bg-white/[0.18] focus-visible:outline-white"
              >
                <div className="relative aspect-[16/10] overflow-hidden rounded-[1rem] bg-[#05163f]">
                  {directions.map((dir, index) => {
                    const isVisible = index === activeIndex;
                    return (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={dir.slug}
                        src={dir.nicheImage}
                        alt={dir.title}
                        loading={index === 0 ? "eager" : "lazy"}
                        decoding="async"
                        className={cn(
                          "absolute inset-0 h-full w-full object-cover object-center transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
                          isVisible ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"
                        )}
                      />
                    );
                  })}
                </div>

                <div className="mt-3.5 px-1 pb-0.5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-lg font-medium tracking-[-0.02em] text-white transition-opacity duration-300">
                      {active.title}
                    </h3>
                    <div className="flex shrink-0 items-center gap-1" aria-hidden="true">
                      {directions.map((dir, index) => (
                        <span
                          key={dir.slug}
                          className={cn(
                            "h-1.5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                            index === activeIndex ? "w-5 bg-white" : "w-1.5 bg-white/30"
                          )}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[0.84rem] leading-relaxed text-white/80">
                    {active.description}
                  </p>

                  <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-2.5">
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-white">
                      <span>Переглянути напрямок</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/card:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
