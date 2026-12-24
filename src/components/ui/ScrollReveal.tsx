"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type ScrollRevealProps = {
  children: ReactNode;
  className?: string;
  /** Delay in milliseconds for gentle stagger effects */
  delay?: number;
  /** Slight vertical entrance offset in px */
  y?: number;
};

export function ScrollReveal({ children, className, delay = 0, y = 18 }: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "hidden" | "visible">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      setState("visible");
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94) {
      setState("visible");
      return;
    }

    setState("hidden");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setState("visible");
            observer.unobserve(entry.target);
            break;
          }
        }
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -36px 0px",
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isHidden = state === "hidden";

  return (
    <div
      ref={ref}
      style={{
        transform: isHidden
          ? `translate3d(0, ${y}px, 0)`
          : "translate3d(0, 0, 0)",
        transitionDelay: state === "visible" && delay > 0 ? `${delay}ms` : "0ms",
      }}
      className={cn(
        "transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transform-none motion-reduce:transition-none",
        isHidden ? "opacity-0 will-change-[opacity,transform]" : "opacity-100",
        className
      )}
    >
      {children}
    </div>
  );
}
