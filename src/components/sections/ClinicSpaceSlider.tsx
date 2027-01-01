"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import { PillLink } from "@/components/ui/PillButton";
import { DEFAULT_ABOUT_SPACE_SLIDES } from "@/lib/site-media";
import { cn } from "@/lib/utils";

export function ClinicSpaceSlider({ images }: { images?: string[] }) {
  const slides = images && images.length > 0 ? images : DEFAULT_ABOUT_SPACE_SLIDES;
  const [activeIndex, setActiveIndex] = useState(0);
  const mobileTrackRef = useRef<HTMLDivElement>(null);

  const safeIndex = Math.min(activeIndex, slides.length - 1);

  const scrollToMobileIndex = (idx: number) => {
    const track = mobileTrackRef.current;
    if (!track) return;
    const child = track.children[idx] as HTMLElement | undefined;
    if (!child) return;
    const paddingLeft = Number.parseFloat(getComputedStyle(track).paddingLeft) || 16;
    track.scrollTo({ left: child.offsetLeft - paddingLeft, behavior: "smooth" });
  };

  const handleMobileScroll = () => {
    const track = mobileTrackRef.current;
    if (!track) return;
    const paddingLeft = Number.parseFloat(getComputedStyle(track).paddingLeft) || 16;
    const scrollPos = track.scrollLeft + paddingLeft;
    let closest = 0;
    let minDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < track.children.length; i += 1) {
      const child = track.children[i] as HTMLElement;
      const dist = Math.abs(child.offsetLeft - scrollPos);
      if (dist < minDist) {
        minDist = dist;
        closest = i;
      }
    }
    if (closest !== safeIndex) {
      setActiveIndex(closest);
    }
  };

  const handlePrev = () => {
    const next = safeIndex <= 0 ? slides.length - 1 : safeIndex - 1;
    setActiveIndex(next);
    scrollToMobileIndex(next);
  };

  const handleNext = () => {
    const next = safeIndex >= slides.length - 1 ? 0 : safeIndex + 1;
    setActiveIndex(next);
    scrollToMobileIndex(next);
  };

  const handleSelectIndex = (idx: number) => {
    setActiveIndex(idx);
    scrollToMobileIndex(idx);
  };

  return (
    <section className="border-t border-border-subtle/70 bg-surface-subtle py-12 sm:py-16 md:py-20">
      <div className="container-clinic">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow-dot text-brand">Простір та обладнання</p>
            <h2 className="mt-2 text-2xl font-normal leading-[1.08] tracking-[-0.03em] text-ink sm:text-4xl">
              Кабінети та апаратура.
            </h2>
          </div>

          <PillLink href="/contact" variant="outline" size="md">
            Контакти
          </PillLink>
        </div>

        {/* Mobile & Tablet: wider native swipeable snap-carousel with no text on photos */}
        <div
          ref={mobileTrackRef}
          onScroll={handleMobileScroll}
          className="-mx-5 mt-6 flex gap-3 overflow-x-auto overflow-y-hidden px-4 pb-2 snap-x snap-mandatory scroll-pl-4 overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-0 md:scroll-pl-0 lg:hidden"
        >
          {slides.map((src, idx) => (
            <div
              key={`mob-${idx}-${src}`}
              className="w-[92vw] shrink-0 snap-start snap-always sm:w-[85vw] md:w-[80%]"
            >
              <div className="aspect-[3/4] overflow-hidden rounded-[1.5rem] bg-[#0a1a3a] shadow-[var(--shadow-card)] sm:aspect-[4/4]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`Простір медичного центру ВенОм — фото ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Desktop: tall clean slider with visible side arrows and no text overlay */}
        <div className="relative mt-8 hidden lg:block">
          <div className="relative h-[560px] w-full overflow-hidden rounded-[2rem] bg-[#0a1a3a] shadow-[var(--shadow-card)] xl:h-[640px]">
            <div
              className="flex h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translateX(-${safeIndex * 100}%)` }}
            >
              {slides.map((src, idx) => (
                <div key={`desk-${idx}-${src}`} className="relative h-full w-full shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`Простір медичного центру ВенОм — фото ${idx + 1}`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-center"
                  />
                </div>
              ))}
            </div>

            {slides.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Попереднє фото"
                  className="absolute left-5 top-1/2 z-10 inline-flex h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/95 text-ink shadow-lg ring-1 ring-black/5 transition-all hover:scale-105 hover:bg-brand hover:text-white"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Наступне фото"
                  className="absolute right-5 top-1/2 z-10 inline-flex h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/95 text-ink shadow-lg ring-1 ring-black/5 transition-all hover:scale-105 hover:bg-brand hover:text-white"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>
        </div>

        {/* Dots indicator */}
        {slides.length > 1 ? (
          <div
            className="mt-5 flex items-center justify-center gap-2"
            role="tablist"
            aria-label="Слайди клініки"
          >
            {slides.map((src, idx) => (
              <button
                key={`dot-${idx}-${src}`}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                aria-label={`Фото ${idx + 1}`}
                onClick={() => handleSelectIndex(idx)}
                className={cn(
                  "h-2 cursor-pointer rounded-full transition-all duration-300",
                  idx === safeIndex ? "w-7 bg-brand" : "w-2 bg-ink/20 hover:bg-ink/40"
                )}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
