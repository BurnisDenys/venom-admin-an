"use client";

import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  Quote,
  Star,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GoogleAvatar, GoogleMark } from "@/components/ui/GoogleAvatar";
import type { PatientReview } from "@/lib/types";
import { cn } from "@/lib/utils";

function isGoogleReviewUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes("/maps/search/")) return false;
  return (
    trimmed.includes("maps.app.goo.gl/") ||
    trimmed.includes("goo.gl/maps/") ||
    trimmed.includes("/maps/contrib/") ||
    trimmed.includes("/maps/reviews/") ||
    trimmed.includes("/maps/place/")
  );
}

type ReviewCardItem = Pick<
  PatientReview,
  | "id"
  | "authorName"
  | "serviceLabel"
  | "rating"
  | "dateLabel"
  | "quote"
  | "avatarBg"
  | "avatarText"
  | "avatarUrl"
  | "googleMapsUrl"
  | "verifiedLabel"
> & {
  source?: PatientReview["source"];
};

type TestimonialsSliderProps = {
  reviews: ReviewCardItem[];
  rating: number;
  reviewCount: number;
  googleMapsUrl: string;
};

export function TestimonialsSlider({
  reviews,
  rating,
  reviewCount,
  googleMapsUrl,
}: TestimonialsSliderProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [perView, setPerView] = useState(3);
  const [selectedReview, setSelectedReview] = useState<ReviewCardItem | null>(null);

  const modalTitleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const mobileTrackRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const updatePerView = () => {
      if (window.innerWidth < 768) {
        setPerView(1);
      } else if (window.innerWidth < 1024) {
        setPerView(2);
      } else {
        setPerView(3);
      }
    };
    updatePerView();
    window.addEventListener("resize", updatePerView);
    return () => window.removeEventListener("resize", updatePerView);
  }, []);

  const totalCards = reviews.length;
  const maxIndex = Math.max(0, totalCards - perView);

  useEffect(() => {
    setCurrentIndex((prev) => Math.min(prev, maxIndex));
  }, [maxIndex]);

  useEffect(() => {
    if (!selectedReview) return;
    closeRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedReview(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [selectedReview]);

  const scrollToTouchIndex = (idx: number) => {
    const track = mobileTrackRef.current;
    if (!track) return;
    const child = track.children[idx] as HTMLElement | undefined;
    if (!child) return;
    const paddingLeft = Number.parseFloat(getComputedStyle(track).paddingLeft) || 20;
    track.scrollTo({ left: child.offsetLeft - paddingLeft, behavior: "smooth" });
  };

  const handlePrev = () => {
    const next = currentIndex <= 0 ? maxIndex : currentIndex - 1;
    setCurrentIndex(next);
    if (perView < 3) scrollToTouchIndex(next);
  };

  const handleNext = () => {
    const next = currentIndex >= maxIndex ? 0 : currentIndex + 1;
    setCurrentIndex(next);
    if (perView < 3) scrollToTouchIndex(next);
  };

  const handleMobileScroll = () => {
    const track = mobileTrackRef.current;
    if (!track || perView >= 3) return;
    const paddingLeft = Number.parseFloat(getComputedStyle(track).paddingLeft) || 20;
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
    if (closest !== currentIndex) {
      setCurrentIndex(closest);
    }
  };

  const slideWidthPercent = 100 / perView;

  return (
    <section
      id="reviews"
      className="relative overflow-hidden bg-surface-subtle py-16 md:py-24"
    >
      <div className="container-clinic">
        {/* Clean minimal header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow-dot text-brand">Відгуки пацієнтів</p>
            <h2 className="mt-2.5 text-3xl font-normal leading-[1.08] tracking-[-0.03em] text-ink sm:text-5xl">
              Реальний досвід.
            </h2>
          </div>

          {/* Mobile/tablet quick arrows in header; desktop arrows are centered with dots below */}
          <div className="flex items-center gap-2.5 lg:hidden">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Попередні відгуки"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-white text-ink transition-colors duration-200 hover:border-brand hover:bg-brand hover:text-white sm:h-11 sm:w-11"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Наступні відгуки"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-white text-ink transition-colors duration-200 hover:border-brand hover:bg-brand hover:text-white sm:h-11 sm:w-11"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Mobile & tablet native swipeable snap-carousel (one-by-one stop) */}
        <div
          ref={mobileTrackRef}
          onScroll={handleMobileScroll}
          className="-mx-5 mt-8 flex gap-4 overflow-x-auto overflow-y-hidden px-5 pb-2 snap-x snap-mandatory scroll-pl-5 overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-0 md:scroll-pl-0 lg:hidden"
        >
          {reviews.map((review) => (
            <div
              key={`mob-${review.id}`}
              className="w-[80vw] max-w-[320px] shrink-0 snap-start snap-always md:w-[calc(50%-0.5rem)] md:max-w-none"
            >
              <article className="flex h-full flex-col justify-between rounded-[1.75rem] border border-border-subtle/70 bg-white p-5 shadow-[0_1px_2px_rgba(11,12,15,0.03),0_10px_28px_-16px_rgba(5,22,63,0.08)]">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`Оцінка ${review.rating} з 5`}
                    >
                      {Array.from({ length: review.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="h-4 w-4 fill-brand text-brand"
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <Quote
                      className="h-5 w-5 fill-brand/90 text-brand/90"
                      aria-hidden="true"
                    />
                  </div>

                  <p className="mt-4 text-[0.92rem] leading-[1.6] text-ink">
                    &ldquo;{review.quote}&rdquo;
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-border-subtle/60 pt-3.5">
                  <button
                    type="button"
                    onClick={() => setSelectedReview(review)}
                    className="group flex min-w-0 cursor-pointer items-center gap-3 text-left"
                    title="Переглянути підтвердження відгуку на Google Картах"
                  >
                    <GoogleAvatar
                      authorName={review.authorName}
                      avatarUrl={review.avatarUrl}
                      avatarBg={review.avatarBg}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink">
                        <span className="truncate">{review.authorName}</span>
                        <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                      </span>
                      <p className="truncate text-[11px] text-ink-muted">{review.serviceLabel}</p>
                    </div>
                  </button>
                </div>
              </article>
            </div>
          ))}

        </div>

        {/* Desktop slider track */}
        <div className="mt-10 hidden overflow-hidden lg:block">
          <div
            className="-mx-3 flex transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform: `translateX(-${currentIndex * slideWidthPercent}%)`,
            }}
          >
            {reviews.map((review) => (
              <div
                key={review.id}
                className="shrink-0 px-3"
                style={{ width: `${slideWidthPercent}%` }}
              >
                <article className="flex h-full flex-col justify-between rounded-[1.75rem] border border-border-subtle/70 bg-white p-6 shadow-[0_1px_2px_rgba(11,12,15,0.03),0_10px_28px_-16px_rgba(5,22,63,0.08)] transition-colors duration-200 hover:border-brand/30 sm:p-7">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div
                        className="flex items-center gap-0.5"
                        aria-label={`Оцінка ${review.rating} з 5`}
                      >
                        {Array.from({ length: review.rating }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="h-4 w-4 fill-brand text-brand"
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <Quote
                        className="h-5 w-5 fill-brand/90 text-brand/90"
                        aria-hidden="true"
                      />
                    </div>

                    <p className="mt-6 text-[0.95rem] leading-[1.65] text-ink">
                      &ldquo;{review.quote}&rdquo;
                    </p>
                  </div>

                  {/* Author row: direct real Google profile link if available, otherwise verified review modal */}
                  <div className="mt-7 flex items-center justify-between gap-3 border-t border-border-subtle/60 pt-4">
                    {isGoogleReviewUrl(review.googleMapsUrl) ? (
                      <a
                        href={review.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex min-w-0 cursor-pointer items-center gap-3.5 text-left"
                        title="Переглянути відгук у Google"
                      >
                        <GoogleAvatar
                          authorName={review.authorName}
                          avatarUrl={review.avatarUrl}
                          avatarBg={review.avatarBg}
                          size="md"
                        />
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1.5 text-[0.9375rem] font-semibold text-ink transition-colors group-hover:text-brand">
                            <span className="truncate underline-offset-4 group-hover:underline">
                              {review.authorName}
                            </span>
                            <BadgeCheck
                              className="h-4 w-4 shrink-0 text-brand"
                              aria-hidden="true"
                            />
                          </span>
                          <p className="truncate text-xs text-ink-muted">{review.serviceLabel}</p>
                        </div>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedReview(review)}
                        className="group flex min-w-0 cursor-pointer items-center gap-3.5 text-left"
                        title="Переглянути підтверджений відгук Google"
                      >
                        <GoogleAvatar
                          authorName={review.authorName}
                          avatarUrl={review.avatarUrl}
                          avatarBg={review.avatarBg}
                          size="md"
                        />
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1.5 text-[0.9375rem] font-semibold text-ink transition-colors group-hover:text-brand">
                            <span className="truncate underline-offset-4 group-hover:underline">
                              {review.authorName}
                            </span>
                            <BadgeCheck
                              className="h-4 w-4 shrink-0 text-brand"
                              aria-hidden="true"
                            />
                          </span>
                          <p className="truncate text-xs text-ink-muted">{review.serviceLabel}</p>
                        </div>
                      </button>
                    )}
                  </div>
                </article>
              </div>
            ))}

          </div>
        </div>

        {/* Bottom bar: centered arrows + pagination dots on desktop, Google rating link */}
        <div className="mt-9 flex flex-col items-center justify-between gap-4 sm:flex-row lg:grid lg:grid-cols-3 lg:items-center">
          <div className="hidden lg:block" aria-hidden="true" />

          <div className="flex items-center justify-center gap-3 lg:justify-self-center">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Попередні відгуки"
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-white text-ink transition-colors duration-200 hover:border-brand hover:bg-brand hover:text-white lg:inline-flex"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-2" role="tablist" aria-label="Слайди відгуків">
              {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={currentIndex === idx}
                  aria-label={`Слайд ${idx + 1}`}
                  onClick={() => {
                    setCurrentIndex(idx);
                    if (perView < 3) scrollToTouchIndex(idx);
                  }}
                  className={cn(
                    "h-2 cursor-pointer rounded-full transition-all duration-300",
                    currentIndex === idx ? "w-7 bg-brand" : "w-2 bg-ink/15 hover:bg-ink/30"
                  )}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Наступні відгуки"
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-white text-ink transition-colors duration-200 hover:border-brand hover:bg-brand hover:text-white lg:inline-flex"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2.5 rounded-full border border-border-subtle bg-white px-4 py-2 text-xs font-semibold text-ink shadow-xs transition-colors hover:border-brand hover:text-brand lg:justify-self-end"
          >
            <GoogleMark className="h-4 w-4" />
            <span>
              {rating}/5 на основі {reviewCount}+ відгуків у Google
            </span>
            <ExternalLink className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Verified Review Modal (portaled to body so transforms never trap fixed positioning) */}
      {mounted && selectedReview
        ? createPortal(
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby={modalTitleId}
            >
              <button
                type="button"
                aria-label="Закрити вікно відгуку"
                onClick={() => setSelectedReview(null)}
                className="fixed inset-0 bg-brand-navy/35 backdrop-blur-md transition-opacity animate-[fadeIn_160ms_ease-out]"
              />

              <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-[2rem] border border-white/60 bg-white/95 p-6 text-ink shadow-[0_24px_70px_-15px_rgba(5,22,63,0.3)] backdrop-blur-xl animate-[popIn_200ms_cubic-bezier(0.22,1,0.36,1)] sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface-subtle px-3.5 py-1.5 text-xs font-semibold text-ink">
                <GoogleMark className="h-4 w-4" />
                <span>{selectedReview.verifiedLabel}</span>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setSelectedReview(null)}
                aria-label="Закрити"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border-subtle text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 flex items-center gap-3.5">
              <GoogleAvatar
                authorName={selectedReview.authorName}
                avatarUrl={selectedReview.avatarUrl}
                avatarBg={selectedReview.avatarBg}
                size="lg"
              />
              <div>
                <h3
                  id={modalTitleId}
                  className="inline-flex items-center gap-1.5 text-lg font-semibold text-ink"
                >
                  {selectedReview.authorName}
                  <BadgeCheck className="h-4.5 w-4.5 text-brand" aria-hidden="true" />
                </h3>
                <p className="text-xs text-ink-muted">
                  {selectedReview.serviceLabel} · {selectedReview.dateLabel}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-1">
              {Array.from({ length: selectedReview.rating }).map((_, idx) => (
                <Star
                  key={idx}
                  className="h-4.5 w-4.5 fill-brand text-brand"
                  aria-hidden="true"
                />
              ))}
              <span className="ml-2 text-xs font-semibold text-ink">
                {selectedReview.rating}.0 / 5.0
              </span>
            </div>

            <blockquote className="mt-4 rounded-2xl border border-border-subtle/70 bg-surface-subtle p-5 text-[0.95rem] leading-relaxed text-ink">
              &ldquo;{selectedReview.quote}&rdquo;
            </blockquote>

            <div className="mt-4 flex items-center gap-2 text-xs text-ink-muted">
              <MapPin className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span>Медичний центр VenOM · вул. Івана Франка, 1, Дрогобич</span>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <a
                href={
                  isGoogleReviewUrl(selectedReview.googleMapsUrl)
                    ? selectedReview.googleMapsUrl
                    : googleMapsUrl
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-hover"
              >
                <GoogleMark className="h-4 w-4 rounded-full bg-white p-0.5" />
                <span>
                  {isGoogleReviewUrl(selectedReview.googleMapsUrl)
                    ? "Відкрити відгук у Google"
                    : "Відгуки клініки на Google Картах"}
                </span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => setSelectedReview(null)}
                className="rounded-full border border-border-subtle px-5 py-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
              >
                Закрити
              </button>
            </div>
          </div>
        </div>,
            document.body
          )
        : null}
    </section>
  );
}
