"use client";

import { Clock, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type AvailableSlot = {
  time: string;
  available: boolean;
  reason: "booked" | "google" | "past" | null;
};

export function TimeSlotPicker({
  hasDate,
  loading,
  slots,
  value,
  onChange,
  isUk = true,
}: {
  hasDate: boolean;
  loading: boolean;
  slots: AvailableSlot[];
  value: string;
  onChange: (nextTime: string) => void;
  isUk?: boolean;
}) {
  if (!hasDate) {
    return (
      <div className="flex items-center gap-2.5 rounded-2xl border border-dashed border-border-subtle bg-white/70 px-4 py-3 text-xs text-ink-muted">
        <Clock className="h-4 w-4 shrink-0 text-ink-placeholder" aria-hidden="true" />
        <span>
          {isUk
            ? "Оберіть дату вище, щоб побачити вільні години"
            : "Select a date above to view available times"}
        </span>
      </div>
    );
  }

  const freeCount = slots.filter((s) => s.available).length;
  const morningSlots = slots.filter((s) => Number(s.time.slice(0, 2)) < 12);
  const afternoonSlots = slots.filter((s) => Number(s.time.slice(0, 2)) >= 12);

  const renderGroup = (label: string, groupSlots: AvailableSlot[]) => {
    if (groupSlots.length === 0) return null;
    return (
      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
          {groupSlots.map((slot) => {
            const picked = value === slot.time;
            return (
              <button
                key={slot.time}
                type="button"
                disabled={!slot.available}
                onClick={() => onChange(picked ? "" : slot.time)}
                className={cn(
                  "h-9 rounded-xl border text-xs font-semibold tabular-nums transition-all duration-150",
                  !slot.available
                    ? "cursor-not-allowed border-border-subtle/50 bg-[#f5f6f8] text-ink-placeholder line-through"
                    : picked
                      ? "cursor-pointer border-brand bg-brand text-white shadow-[0_6px_14px_-6px_rgba(11,99,246,0.65)]"
                      : "cursor-pointer border-border-subtle/80 bg-white text-ink hover:border-brand/50 hover:bg-brand-soft/40 hover:text-brand"
                )}
              >
                {slot.time}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-border-subtle/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(11,12,15,0.03)] sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-ink">
          <Clock className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
          {isUk ? "Оберіть час" : "Choose a time"}
        </span>

        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" />
        ) : value ? (
          <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand tabular-nums">
            {value}
          </span>
        ) : slots.length > 0 ? (
          <span className="text-[11px] text-ink-muted">
            {isUk ? `Вільно: ${freeCount}` : `Open: ${freeCount}`}
          </span>
        ) : null}
      </div>

      {loading ? (
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-9 animate-pulse rounded-xl bg-[#f2f4f7]" />
          ))}
        </div>
      ) : slots.length === 0 ? (
        <p className="py-1 text-xs text-ink-muted">
          {isUk ? "На обрану дату клініка не працює." : "Clinic is closed on this date."}
        </p>
      ) : (
        <div className="space-y-3">
          {renderGroup(isUk ? "Ранок" : "Morning", morningSlots)}
          {renderGroup(isUk ? "День" : "Afternoon", afternoonSlots)}
        </div>
      )}
    </div>
  );
}
