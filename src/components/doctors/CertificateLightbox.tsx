"use client";

import {
  Award,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Maximize2,
  RotateCcw,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import type { Certificate } from "@/lib/types";
import { cn } from "@/lib/utils";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

export function CertificateGallery({
  doctorName,
  certificates,
  locale = "en",
}: {
  doctorName: string;
  certificates: Certificate[];
  locale?: "en" | "uk";
}) {
  const isUk = locale === "uk";
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const titleId = useId();

  const activeCert = activeIndex !== null ? certificates[activeIndex] ?? null : null;

  const closeModal = useCallback(() => {
    setActiveIndex(null);
    setZoom(1);
  }, []);

  const showPrev = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || certificates.length === 0) return prev;
      return (prev - 1 + certificates.length) % certificates.length;
    });
    setZoom(1);
  }, [certificates.length]);

  const showNext = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || certificates.length === 0) return prev;
      return (prev + 1) % certificates.length;
    });
    setZoom(1);
  }, [certificates.length]);

  const zoomIn = useCallback(() => {
    setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(1))));
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(1))));
  }, []);

  const resetZoom = useCallback(() => {
    setZoom(1);
  }, []);

  useEffect(() => {
    if (activeIndex === null) return;

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
      else if (event.key === "ArrowLeft") showPrev();
      else if (event.key === "ArrowRight") showNext();
      else if (event.key === "+" || event.key === "=") zoomIn();
      else if (event.key === "-") zoomOut();
      else if (event.key === "0") resetZoom();
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKey);
    };
  }, [activeIndex, closeModal, resetZoom, showNext, showPrev, zoomIn, zoomOut]);

  if (certificates.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-border-subtle bg-surface-subtle p-10 text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-brand shadow-sm ring-1 ring-border-subtle">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <h3 className="mt-4 text-base font-semibold text-ink">
          {isUk ? "Сертифікати скоро з'являться" : "Certificates pending upload"}
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-body">
          {isUk ? (
            <>Дипломи та підтвердження кваліфікації спеціаліста {doctorName} додаються.</>
          ) : (
            <>
              Diplomas and specialty certificates for {doctorName} are managed in{" "}
              <span className="font-medium text-ink">/admin/doctors</span> and will appear here once
              verified.
            </>
          )}
        </p>
      </div>
    );
  }

  return (
    <>
      <div
        className={cn(
          "grid gap-5 sm:grid-cols-2",
          certificates.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
        )}
      >
        {certificates.map((cert, index) => (
          <button
            key={cert.id}
            type="button"
            onClick={() => {
              setActiveIndex(index);
              setZoom(1);
            }}
            className="group card-contour cursor-pointer overflow-hidden rounded-3xl border border-border-subtle bg-white text-left"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-surface-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cert.imageUrl}
                alt={cert.title}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              <span className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-ink/75 text-white opacity-90 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-ink shadow-sm">
                {cert.year}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <Award className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-semibold leading-snug text-ink">
                    {cert.title}
                  </p>
                  <p className="mt-1 truncate text-xs text-ink-muted">{cert.issuer}</p>
                  {cert.description ? (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-body">
                      {cert.description}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {activeCert && activeIndex !== null ? (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-brand-navy/95 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          {/* Top toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 text-white sm:px-6">
            <div className="min-w-0">
              <h3 id={titleId} className="truncate text-sm font-semibold sm:text-base">
                {activeCert.title}
              </h3>
              <p className="truncate text-xs text-white/70">
                {activeCert.issuer} · {activeCert.year} · {activeIndex + 1} / {certificates.length}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={zoomOut}
                disabled={zoom <= MIN_ZOOM}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="min-w-[3.2rem] text-center text-xs font-medium tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={zoomIn}
                disabled={zoom >= MAX_ZOOM}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={resetZoom}
                disabled={zoom === 1}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
                aria-label="Reset zoom"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <a
                href={activeCert.imageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label="Open original image in new tab"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={closeModal}
                className="ml-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink hover:bg-surface-muted"
                aria-label="Close lightbox"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Main viewer */}
          <div className="relative flex-1 overflow-auto p-4 sm:p-8">
            <div className="flex min-h-full items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeCert.imageUrl}
                alt={activeCert.title}
                onDoubleClick={() => (zoom === 1 ? setZoom(2) : resetZoom())}
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: "center center",
                }}
                className={cn(
                  "max-h-[72vh] max-w-full rounded-xl bg-white object-contain shadow-2xl transition-transform duration-200",
                  zoom > 1 ? "cursor-zoom-out" : "cursor-zoom-in"
                )}
              />
            </div>

            {certificates.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={showPrev}
                  className="fixed left-4 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25"
                  aria-label="Previous certificate"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  className="fixed right-4 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25"
                  aria-label="Next certificate"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            ) : null}
          </div>

          {/* Bottom caption & thumbnails */}
          <div className="border-t border-white/10 px-4 py-3 text-white sm:px-6">
            {activeCert.description ? (
              <p className="mb-3 text-center text-xs text-white/80">{activeCert.description}</p>
            ) : null}

            {certificates.length > 1 ? (
              <div className="flex items-center justify-center gap-2 overflow-x-auto pb-1">
                {certificates.map((cert, index) => (
                  <button
                    key={cert.id}
                    type="button"
                    onClick={() => {
                      setActiveIndex(index);
                      setZoom(1);
                    }}
                    className={cn(
                      "relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all",
                      index === activeIndex
                        ? "border-brand-light opacity-100"
                        : "border-transparent opacity-55 hover:opacity-90"
                    )}
                    aria-label={`View certificate ${cert.title}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cert.imageUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
