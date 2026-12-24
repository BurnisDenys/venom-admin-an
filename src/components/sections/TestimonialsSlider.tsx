"use client";

import {
  BadgeCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  MessageSquarePlus,
  Quote,
  Star,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import type { PatientReview } from "@/lib/types";
import { cn, getInitials } from "@/lib/utils";

function GoogleMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.6H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.4l4-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4 3.11C6.23 6.88 8.88 4.77 12 4.77Z"
      />
    </svg>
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
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [serviceLabel, setServiceLabel] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [quote, setQuote] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const modalTitleId = useId();
  const addModalTitleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const addCloseRef = useRef<HTMLButtonElement>(null);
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

  // +1 for the final "Add Review" card
  const totalCards = reviews.length + 1;
  const maxIndex = Math.max(0, totalCards - perView);

  useEffect(() => {
    setCurrentIndex((prev) => Math.min(prev, maxIndex));
  }, [maxIndex]);

  useEffect(() => {
    if (!selectedReview && !addModalOpen) return;
    if (selectedReview) closeRef.current?.focus();
    if (addModalOpen) addCloseRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedReview(null);
        setAddModalOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [selectedReview, addModalOpen]);

  const openAddModal = () => {
    setSubmitError(null);
    setSubmitSuccess(false);
    setAddModalOpen(true);
  };

  const handleReviewSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (authorName.trim().length < 2) {
      setSubmitError("Введіть ваше ім'я (мінімум 2 символи).");
      return;
    }
    if (quote.trim().length < 5) {
      setSubmitError("Напишіть короткий відгук (мінімум 5 символів).");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: authorName.trim(),
          serviceLabel: serviceLabel.trim(),
          rating: reviewRating,
          quote: quote.trim(),
          website,
        }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(data?.error || "Не вдалося надіслати відгук.");
      }
      setSubmitSuccess(true);
      setAuthorName("");
      setServiceLabel("");
      setReviewRating(5);
      setQuote("");
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Не вдалося надіслати відгук. Спробуйте пізніше."
      );
    } finally {
      setSubmitting(false);
    }
  };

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
          className="-mx-5 mt-8 flex gap-4 overflow-x-auto px-5 pb-2 snap-x snap-mandatory scroll-pl-5 overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-0 md:scroll-pl-0 lg:hidden"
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
                    <span
                      className={cn(
                        "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ring-2 ring-white",
                        review.avatarBg,
                        review.avatarText
                      )}
                    >
                      {getInitials(review.authorName)}
                    </span>
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink">
                        <span className="truncate">{review.authorName}</span>
                        <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                      </span>
                      <p className="truncate text-[11px] text-ink-muted">{review.serviceLabel}</p>
                    </div>
                  </button>

                  {review.googleMapsUrl ? (
                    <button
                      type="button"
                      onClick={() => setSelectedReview(review)}
                      aria-label={`Офіційний відгук від ${review.authorName} на Google Картах`}
                      className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border-subtle/80 bg-surface-subtle"
                    >
                      <GoogleMark className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              </article>
            </div>
          ))}

          {/* Last card on mobile: Add Review */}
          <div className="w-[80vw] max-w-[320px] shrink-0 snap-start snap-always md:w-[calc(50%-0.5rem)] md:max-w-none">
            <button
              type="button"
              onClick={openAddModal}
              className="group flex h-full min-h-[230px] w-full cursor-pointer flex-col items-center justify-center rounded-[1.75rem] border-2 border-dashed border-brand/35 bg-white/80 p-6 text-center transition-all duration-200 hover:border-brand hover:bg-white"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand transition-transform duration-200 group-hover:scale-105">
                <MessageSquarePlus className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="mt-4 text-base font-semibold text-ink">Додати відгук</span>
              <span className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                Поділіться враженням про візит у клініку VenOM
              </span>
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-brand-hover">
                Залишити відгук
              </span>
            </button>
          </div>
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

                  {/* Author row with clickable name -> Google Maps verification modal */}
                  <div className="mt-7 flex items-center justify-between gap-3 border-t border-border-subtle/60 pt-4">
                    <button
                      type="button"
                      onClick={() => setSelectedReview(review)}
                      className="group flex min-w-0 cursor-pointer items-center gap-3.5 text-left"
                      title="Переглянути підтвердження відгуку на Google Картах"
                    >
                      <span
                        className={cn(
                          "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold ring-2 ring-white transition-transform duration-200 group-hover:scale-105",
                          review.avatarBg,
                          review.avatarText
                        )}
                      >
                        {getInitials(review.authorName)}
                      </span>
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

                    {review.googleMapsUrl ? (
                      <button
                        type="button"
                        onClick={() => setSelectedReview(review)}
                        aria-label={`Офіційний відгук від ${review.authorName} на Google Картах`}
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border-subtle/80 bg-surface-subtle transition-colors hover:border-brand/40 hover:bg-brand-soft"
                      >
                        <GoogleMark className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </article>
              </div>
            ))}

            {/* Last card on desktop: Add Review */}
            <div
              className="shrink-0 px-3"
              style={{ width: `${slideWidthPercent}%` }}
            >
              <button
                type="button"
                onClick={openAddModal}
                className="group flex h-full min-h-[260px] w-full cursor-pointer flex-col items-center justify-center rounded-[1.75rem] border-2 border-dashed border-brand/35 bg-white/80 p-7 text-center shadow-[0_1px_2px_rgba(11,12,15,0.03),0_10px_28px_-16px_rgba(5,22,63,0.08)] transition-all duration-200 hover:border-brand hover:bg-white"
              >
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-brand transition-transform duration-200 group-hover:scale-105">
                  <MessageSquarePlus className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="mt-4 text-lg font-semibold text-ink">Додати відгук</span>
                <span className="mt-1.5 max-w-[24ch] text-xs leading-relaxed text-ink-muted">
                  Поділіться враженням про візит у клініку VenOM
                </span>
                <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2.5 text-xs font-semibold text-white transition-colors group-hover:bg-brand-hover">
                  Залишити відгук
                </span>
              </button>
            </div>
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
              <span
                className={cn(
                  "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-semibold",
                  selectedReview.avatarBg,
                  selectedReview.avatarText
                )}
              >
                {getInitials(selectedReview.authorName)}
              </span>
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
              {selectedReview.googleMapsUrl ? (
                <a
                  href={selectedReview.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-hover"
                >
                  <GoogleMark className="h-4 w-4 rounded-full bg-white p-0.5" />
                  <span>Відкрити на Google Картах</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : null}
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

      {/* Add Patient Review Modal (portaled to body with light blurred backdrop) */}
      {mounted && addModalOpen
        ? createPortal(
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby={addModalTitleId}
            >
              <button
                type="button"
                aria-label="Закрити форму відгуку"
                onClick={() => setAddModalOpen(false)}
                className="fixed inset-0 bg-brand-navy/35 backdrop-blur-md transition-opacity animate-[fadeIn_160ms_ease-out]"
              />

              <div className="relative z-10 max-h-[88svh] w-full max-w-lg overflow-y-auto rounded-[2rem] border border-white/60 bg-white/95 p-6 text-ink shadow-[0_24px_70px_-15px_rgba(5,22,63,0.3)] backdrop-blur-xl animate-[popIn_200ms_cubic-bezier(0.22,1,0.36,1)] sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow-dot text-brand">Ваш досвід</p>
                <h3 id={addModalTitleId} className="mt-1.5 text-2xl font-normal tracking-[-0.025em] text-ink">
                  Залишити відгук
                </h3>
                <p className="mt-1 text-sm text-ink-muted">
                  Поділіться враженням — після перевірки адміністратором відгук з&apos;явиться на сайті.
                </p>
              </div>
              <button
                ref={addCloseRef}
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Закрити"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border-subtle text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submitSuccess ? (
              <div className="mt-6 rounded-2xl bg-surface-subtle p-6 text-center">
                <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <h4 className="mt-3 text-lg font-semibold text-ink">Дякуємо за відгук!</h4>
                <p className="mt-1.5 text-sm text-ink-muted">
                  Ваш відгук збережено та передано на модерацію адміністратору.
                </p>
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="mt-5 rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
                >
                  Готово
                </button>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="mt-5 space-y-4" noValidate>
                <input
                  type="text"
                  name="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  className="hidden"
                  aria-hidden="true"
                />

                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-ink">Оцінка</span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`Оцінка ${star} з 5`}
                        className="cursor-pointer rounded-lg p-1 transition-transform hover:scale-110"
                      >
                        <Star
                          className={cn(
                            "h-6 w-6 transition-colors",
                            star <= reviewRating
                              ? "fill-brand text-brand"
                              : "text-border-subtle"
                          )}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-medium text-ink-muted">
                      {reviewRating} з 5
                    </span>
                  </div>
                </div>

                <div>
                  <label htmlFor="review-author" className="mb-1.5 block text-xs font-semibold text-ink">
                    Ваше ім&apos;я
                  </label>
                  <input
                    id="review-author"
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Наприклад, Олександр К."
                    className="w-full rounded-xl border border-transparent bg-[#f4f5f7] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-placeholder focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="review-service" className="mb-1.5 block text-xs font-semibold text-ink">
                    Послуга або напрямок <span className="font-normal text-ink-muted">(необов&apos;язково)</span>
                  </label>
                  <input
                    id="review-service"
                    type="text"
                    value={serviceLabel}
                    onChange={(e) => setServiceLabel(e.target.value)}
                    placeholder="Наприклад, УЗД судин або консультація кардіолога"
                    className="w-full rounded-xl border border-transparent bg-[#f4f5f7] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-placeholder focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="review-quote" className="mb-1.5 block text-xs font-semibold text-ink">
                    Ваш відгук
                  </label>
                  <textarea
                    id="review-quote"
                    rows={3}
                    required
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    placeholder="Розкажіть про ваші враження від візиту..."
                    className="w-full resize-none rounded-xl border border-transparent bg-[#f4f5f7] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-placeholder focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>

                {submitError ? (
                  <p className="rounded-xl bg-danger/10 px-3 py-2 text-xs font-medium text-danger" role="alert">
                    {submitError}
                  </p>
                ) : null}

                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(false)}
                    className="cursor-pointer rounded-full border border-border-subtle px-5 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
                  >
                    Скасувати
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="cursor-pointer rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-hover disabled:opacity-60"
                  >
                    {submitting ? "Надсилаємо..." : "Надіслати відгук"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>,
            document.body
          )
        : null}
    </section>
  );
}
