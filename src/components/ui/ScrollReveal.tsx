"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ScrollRevealVariant = "up" | "down" | "left" | "right" | "scale" | "fade";

type ScrollRevealProps = {
  children: ReactNode;
  className?: string;
  /** Delay in milliseconds for gentle stagger effects */
  delay?: number;
  /** Slight vertical entrance offset in px (alias for distance on up/down) */
  y?: number;
  /** Entrance offset in px for directional variants */
  distance?: number;
  /** Animation duration in milliseconds */
  duration?: number;
  /** Subtle motion style */
  variant?: ScrollRevealVariant;
  /** Include a gentle scale settle (0.98 -> 1) on directional reveals */
  subtleScale?: boolean;
};

function getHiddenTransform(
  variant: ScrollRevealVariant,
  distance: number,
  subtleScale: boolean
): string {
  const scalePart = subtleScale && variant !== "fade" ? " scale(0.975)" : "";
  switch (variant) {
    case "down":
      return `translate3d(0, -${distance}px, 0)${scalePart}`;
    case "left":
      return `translate3d(${distance}px, 0, 0)${scalePart}`;
    case "right":
      return `translate3d(-${distance}px, 0, 0)${scalePart}`;
    case "scale":
      return "translate3d(0, 14px, 0) scale(0.95)";
    case "fade":
      return "translate3d(0, 0, 0)";
    case "up":
    default:
      return `translate3d(0, ${distance}px, 0)${scalePart}`;
  }
}

const callbacks = new WeakMap<Element, () => void>();
let normalObserver: IntersectionObserver | null = null;
let tallObserver: IntersectionObserver | null = null;

function getSharedObserver(isTall: boolean): IntersectionObserver | null {
  if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
    return null;
  }

  if (isTall) {
    if (!tallObserver) {
      tallObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              const cb = callbacks.get(entry.target);
              if (cb) {
                callbacks.delete(entry.target);
                cb();
              }
              tallObserver?.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.04, rootMargin: "0px 0px -20px 0px" }
      );
    }
    return tallObserver;
  }

  if (!normalObserver) {
    normalObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const cb = callbacks.get(entry.target);
            if (cb) {
              callbacks.delete(entry.target);
              cb();
            }
            normalObserver?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -20px 0px" }
    );
  }
  return normalObserver;
}

export function ScrollReveal({
  children,
  className,
  delay = 0,
  y = 22,
  distance,
  duration = 850,
  variant = "up",
  subtleScale = false,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "hidden" | "visible">("idle");
  const [animating, setAnimating] = useState(false);

  const offset = distance ?? y;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

    if (prefersReduced || isMobile || typeof IntersectionObserver === "undefined") {
      setState("visible");
      return;
    }

    const rect = el.getBoundingClientRect();
    const isAlreadyInView = rect.top < window.innerHeight * 0.94 && rect.bottom > 0;
    if (isAlreadyInView) {
      setState("visible");
      return;
    }

    setState("hidden");
    setAnimating(true);

    const isTall = rect.height > window.innerHeight * 0.7;
    const observer = getSharedObserver(isTall);
    if (!observer) {
      setState("visible");
      return;
    }

    callbacks.set(el, () => {
      requestAnimationFrame(() => {
        setState("visible");
      });
    });
    observer.observe(el);

    return () => {
      callbacks.delete(el);
      observer.unobserve(el);
    };
  }, []);

  useEffect(() => {
    if (state !== "visible" || !animating) return;
    const timeout = window.setTimeout(() => {
      setAnimating(false);
    }, duration + delay + 80);
    return () => window.clearTimeout(timeout);
  }, [state, animating, duration, delay]);

  const isHidden = state === "hidden";

  return (
    <div
      ref={ref}
      style={{
        transform: isHidden
          ? getHiddenTransform(variant, offset, subtleScale)
          : subtleScale
            ? "translate3d(0, 0, 0) scale(1)"
            : "translate3d(0, 0, 0)",
        transitionDuration: `${duration}ms`,
        transitionDelay: state === "visible" && delay > 0 ? `${delay}ms` : "0ms",
        transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
      }}
      className={cn(
        "transition-[opacity,transform] motion-reduce:transform-none motion-reduce:transition-none",
        animating && "will-change-[opacity,transform]",
        isHidden ? "opacity-0" : "opacity-100",
        className
      )}
    >
      {children}
    </div>
  );
}
