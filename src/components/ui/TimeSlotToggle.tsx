"use client";

export type TimeSlot = "morning" | "afternoon";

export function TimeSlotToggle({
  value,
  onChange,
  disabledAfternoon = false,
  isUk = true,
}: {
  value: TimeSlot;
  onChange: (next: TimeSlot) => void;
  disabledAfternoon?: boolean;
  isUk?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={isUk ? "Зручний час дня" : "Preferred time of day"}
      className="relative grid grid-cols-2 rounded-full bg-white p-1 shadow-[0_1px_2px_rgba(11,12,15,0.04)]"
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-1 left-1 top-1 w-[calc(50%-4px)] rounded-full bg-brand shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          value === "afternoon" ? "translate-x-full" : "translate-x-0"
        }`}
      />
      <button
        type="button"
        role="radio"
        aria-checked={value === "morning"}
        onClick={() => onChange("morning")}
        className={`relative z-10 cursor-pointer rounded-full px-3 py-2 text-sm font-medium transition-colors duration-200 ${
          value === "morning"
            ? "text-white"
            : "text-ink-secondary [@media(hover:hover)]:hover:text-ink"
        }`}
      >
        {isUk ? "Зранку" : "Morning"}
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={value === "afternoon"}
        disabled={disabledAfternoon}
        onClick={() => onChange("afternoon")}
        className={`relative z-10 rounded-full px-3 py-2 text-sm font-medium transition-colors duration-200 ${
          disabledAfternoon
            ? "cursor-not-allowed text-ink-placeholder"
            : value === "afternoon"
              ? "cursor-pointer text-white"
              : "cursor-pointer text-ink-secondary [@media(hover:hover)]:hover:text-ink"
        }`}
      >
        {isUk ? "Після обіду" : "Afternoon"}
      </button>
    </div>
  );
}
