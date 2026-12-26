"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export type FaqItem = {
  question: string;
  answer: string;
};

function PlusMinusIcon({ isOpen }: { isOpen?: boolean }) {
  return (
    <span className="relative flex h-3.5 w-3.5 items-center justify-center" aria-hidden="true">
      {/* Horizontal bar */}
      <span
        className={cn(
          "absolute h-[1.5px] w-3.5 rounded-full bg-current transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          isOpen ? "rotate-180" : "rotate-0 group-open:rotate-180"
        )}
      />
      {/* Vertical bar rotates into horizontal to morph + into - */}
      <span
        className={cn(
          "absolute h-3.5 w-[1.5px] rounded-full bg-current transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          isOpen
            ? "rotate-90 scale-y-90 opacity-0"
            : "rotate-0 scale-y-100 opacity-100 group-open:rotate-90 group-open:scale-y-90 group-open:opacity-0"
        )}
      />
    </span>
  );
}

export function FaqAccordion({
  items,
  variant = "light",
  defaultOpenIndex = -1,
}: {
  items: FaqItem[];
  variant?: "light" | "dark";
  defaultOpenIndex?: number;
}) {
  const [openIndex, setOpenIndex] = useState<number>(defaultOpenIndex);

  if (variant === "dark") {
    return (
      <div className="divide-y divide-white/15 border-b border-white/15">
        {items.map((item, index) => {
          const isOpen = openIndex === index;
          return (
            <div key={item.question} className="py-5 first:pt-2 sm:py-6">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : index)}
                className="flex w-full cursor-pointer items-center justify-between gap-5 text-left text-base font-normal leading-snug text-white transition-colors hover:text-white/90 sm:text-xl"
              >
                <span>{item.question}</span>
                <span
                  className={cn(
                    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-[background-color,color,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-10 sm:w-10",
                    isOpen
                      ? "rotate-180 bg-white text-[#040f2e]"
                      : "rotate-0 bg-white/12 text-white hover:bg-white/20"
                  )}
                  aria-hidden="true"
                >
                  <PlusMinusIcon isOpen={isOpen} />
                </span>
              </button>
              <div
                className={cn(
                  "grid transition-[grid-template-rows,opacity,margin] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
                  isOpen ? "mt-3.5 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                )}
              >
                <div className="overflow-hidden">
                  <p className="max-w-2xl pb-1 text-[0.95rem] leading-relaxed text-white/70">
                    {item.answer}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="divide-y divide-border-subtle rounded-3xl border border-border-subtle bg-white">
      {items.map((item) => (
        <details key={item.question} className="group px-6 py-5 sm:px-7">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-ink marker:hidden">
            <span>{item.question}</span>
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink transition-[background-color,color,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-open:rotate-180 group-open:bg-brand group-open:text-white">
              <PlusMinusIcon />
            </span>
          </summary>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-body">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
