"use client";

import { useMemo, useState } from "react";
import type { Doctor } from "@/lib/types";
import { DoctorCard } from "./DoctorCard";
import { cn } from "@/lib/utils";

type TeamGridClientProps = {
  doctors: Doctor[];
  locale?: "en" | "uk";
  initialSpecialty?: string;
};

const ALL_KEY = "__all__";

export function TeamGridClient({
  doctors,
  locale = "uk",
  initialSpecialty,
}: TeamGridClientProps) {
  const isUk = locale === "uk";
  const resolvedInitial = useMemo(() => {
    if (!initialSpecialty) return ALL_KEY;
    const match = doctors.find(
      (d) => d.specialtyBadge.toLowerCase() === initialSpecialty.toLowerCase()
    );
    return match ? match.specialtyBadge : ALL_KEY;
  }, [doctors, initialSpecialty]);

  const [selected, setSelected] = useState<string>(resolvedInitial);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const doc of doctors) {
      counts.set(doc.specialtyBadge, (counts.get(doc.specialtyBadge) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([label, count]) => ({ label, count }));
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    if (selected === ALL_KEY) return doctors;
    return doctors.filter((doc) => doc.specialtyBadge === selected);
  }, [doctors, selected]);

  return (
    <div>
      {/* Minimal filter pill bar */}
      <div
        className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden"
        role="tablist"
        aria-label={isUk ? "Фільтр за спеціалізацією" : "Filter by specialty"}
      >
        <button
          type="button"
          role="tab"
          aria-selected={selected === ALL_KEY}
          onClick={() => setSelected(ALL_KEY)}
          className={cn(
            "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-all duration-200 sm:text-[0.8125rem]",
            selected === ALL_KEY
              ? "bg-ink text-white shadow-xs"
              : "border border-border-subtle bg-white text-ink-secondary hover:border-ink/30 hover:text-ink"
          )}
        >
          <span>{isUk ? "Усі" : "All"}</span>
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums",
              selected === ALL_KEY ? "bg-white/20 text-white" : "bg-surface-muted text-ink-muted"
            )}
          >
            {doctors.length}
          </span>
        </button>

        {categories.map((cat) => {
          const active = selected === cat.label;
          return (
            <button
              key={cat.label}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelected(cat.label)}
              className={cn(
                "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-all duration-200 sm:text-[0.8125rem]",
                active
                  ? "bg-brand text-white shadow-xs"
                  : "border border-border-subtle bg-white text-ink-secondary hover:border-brand/40 hover:text-brand"
              )}
            >
              <span>{cat.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums",
                  active ? "bg-white/25 text-white" : "bg-surface-muted text-ink-muted"
                )}
              >
                {cat.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Mobile horizontal swipe hint */}
      <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-ink-muted sm:hidden">
        {isUk ? `Гортайте картки · ${filteredDoctors.length}` : `Swipe cards · ${filteredDoctors.length}`}
      </p>

      {/* Mobile swipeable snap-carousel, 2/3-column grid on tablet/desktop */}
      <div className="-mx-5 mt-3 flex gap-4 overflow-x-auto px-5 pb-3 snap-x snap-mandatory scroll-pl-5 overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:mt-8 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:px-0 sm:pb-0 lg:mt-10 lg:grid-cols-3 lg:gap-x-7 lg:gap-y-12">
        {filteredDoctors.map((doctor, index) => (
          <div
            key={doctor.id}
            className="w-[78vw] max-w-[300px] shrink-0 snap-start snap-always sm:w-auto sm:max-w-none"
          >
            <DoctorCard
              doctor={doctor}
              locale={locale}
              toneIndex={index}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
