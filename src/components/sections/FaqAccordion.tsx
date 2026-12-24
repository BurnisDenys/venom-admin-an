"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export type FaqItem = {
  question: string;
  answer: string;
};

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
                    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-200 sm:h-10 sm:w-10",
                    isOpen
                      ? "bg-white text-[#040f2e]"
                      : "bg-white/12 text-white hover:bg-white/20"
                  )}
                  aria-hidden="true"
                >
                  {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </span>
              </button>
              <div
                className={cn(
                  "grid transition-all duration-300 ease-out",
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
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink transition-transform duration-200 group-open:rotate-45 group-open:bg-brand group-open:text-white">
              <Plus className="h-4 w-4" aria-hidden="true" />
            </span>
          </summary>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-body">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
