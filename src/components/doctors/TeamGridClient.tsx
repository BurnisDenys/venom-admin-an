"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import type { Doctor } from "@/lib/types";
import { DoctorCard } from "./DoctorCard";
import { cn } from "@/lib/utils";

type TeamGridClientProps = {
  doctors: Doctor[];
  locale?: "en" | "uk";
  initialSpecialty?: string;
};

const ALL_KEY = "__all__";

function pluralizeSpecialistsUk(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "спеціаліст";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "спеціалісти";
  return "спеціалістів";
}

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
  const cardsTrackRef = useRef<HTMLDivElement>(null);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const doc of doctors) {
      counts.set(doc.specialtyBadge, (counts.get(doc.specialtyBadge) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "uk"));
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    if (selected === ALL_KEY) return doctors;
    return doctors.filter((doc) => doc.specialtyBadge === selected);
  }, [doctors, selected]);

  const handleSelectFilter = (nextKey: string, buttonEl?: HTMLButtonElement | null) => {
    setSelected(nextKey);
    buttonEl?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
    cardsTrackRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  };

  const scrollCardsBy = (direction: -1 | 1) => {
    const track = cardsTrackRef.current;
    if (!track) return;
    const step = Math.max(260, track.clientWidth * 0.78);
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  const countLabel = isUk
    ? `${filteredDoctors.length} ${pluralizeSpecialistsUk(filteredDoctors.length)}`
    : `${filteredDoctors.length} ${filteredDoctors.length === 1 ? "specialist" : "specialists"}`;

  return (
    <div>
      {/* Clean, swipeable specialty filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div
          className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 snap-x snap-proximity scroll-pl-5 overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          role="tablist"
          aria-label={isUk ? "Фільтр за спеціалізацією" : "Filter by specialty"}
        >
          <button
            type="button"
            role="tab"
            aria-selected={selected === ALL_KEY}
            onClick={(e) => handleSelectFilter(ALL_KEY, e.currentTarget)}
            className={cn(
              "inline-flex shrink-0 snap-start cursor-pointer items-center rounded-full px-4 py-2 text-[0.8125rem] font-medium transition-colors duration-200",
              selected === ALL_KEY
                ? "bg-ink text-white"
                : "border border-border-subtle bg-white text-ink-secondary hover:border-ink/30 hover:text-ink"
            )}
          >
            {isUk ? "Усі" : "All"}
          </button>

          {categories.map((cat) => {
            const active = selected === cat.label;
            return (
              <button
                key={cat.label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={(e) => handleSelectFilter(cat.label, e.currentTarget)}
                className={cn(
                  "inline-flex shrink-0 snap-start cursor-pointer items-center rounded-full px-4 py-2 text-[0.8125rem] font-medium transition-colors duration-200",
                  active
                    ? "bg-brand text-white"
                    : "border border-border-subtle bg-white text-ink-secondary hover:border-brand/40 hover:text-brand"
                )}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <p className="hidden shrink-0 pt-2 text-xs font-medium text-ink-muted tabular-nums sm:block">
          {countLabel}
        </p>
      </div>

      {/* Mobile status & quick swipe controls */}
      <div className="mt-4 flex items-center justify-between gap-3 sm:hidden">
        <p className="text-xs font-medium text-ink-muted tabular-nums">
          {countLabel} · {isUk ? "свайпайте картки" : "swipe cards"}
        </p>

        {filteredDoctors.length > 1 ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollCardsBy(-1)}
              aria-label={isUk ? "Попередній спеціаліст" : "Previous specialist"}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-white text-ink transition-colors active:bg-surface-subtle"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollCardsBy(1)}
              aria-label={isUk ? "Наступний спеціаліст" : "Next specialist"}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-white text-ink transition-colors active:bg-surface-subtle"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      {/* Mobile swipeable snap-carousel, 2/3-column grid on tablet/desktop */}
      <div
        ref={cardsTrackRef}
        className="-mx-5 mt-3 flex gap-4 overflow-x-auto overflow-y-hidden px-5 pb-3 snap-x snap-mandatory scroll-pl-5 overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:mt-8 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:px-0 sm:pb-0 lg:mt-10 lg:grid-cols-3 lg:gap-x-7 lg:gap-y-12"
      >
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
