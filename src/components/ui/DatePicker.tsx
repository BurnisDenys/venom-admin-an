"use client";

import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const MONTHS_UK = [
  "Січень",
  "Лютий",
  "Березень",
  "Квітень",
  "Травень",
  "Червень",
  "Липень",
  "Серпень",
  "Вересень",
  "Жовтень",
  "Листопад",
  "Грудень",
];

const MONTHS_GENITIVE_UK = [
  "січня",
  "лютого",
  "березня",
  "квітня",
  "травня",
  "червня",
  "липня",
  "серпня",
  "вересня",
  "жовтня",
  "листопада",
  "грудня",
];

const WEEKDAYS_UK = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
const WEEKDAYS_SHORT_UK = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"];

const MONTHS_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function toIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseIso(iso: string): Date | null {
  if (!iso) return null;
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatDisplayDate(iso: string, isUk: boolean): string {
  const date = parseIso(iso);
  if (!date) return "";
  if (isUk) {
    return `${date.getDate()} ${MONTHS_GENITIVE_UK[date.getMonth()]}, ${WEEKDAYS_SHORT_UK[date.getDay()]}`;
  }
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", weekday: "short" });
}

function getNextWorkingDay(offsetDays: number): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1); // Skip Sunday
  return d;
}

type DatePickerProps = {
  id?: string;
  value: string;
  minDate: string;
  onChange: (nextIso: string) => void;
  hasError?: boolean;
  isUk?: boolean;
};

export function DatePicker({
  id,
  value,
  minDate,
  onChange,
  hasError = false,
  isUk = true,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const todayIso = useMemo(() => toIso(today), [today]);

  const initialMonth = useMemo(() => {
    const parsed = parseIso(value) ?? today;
    return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
  }, [value, today]);

  const [viewMonth, setViewMonth] = useState<Date>(initialMonth);

  useEffect(() => {
    if (open) {
      const parsed = parseIso(value) ?? today;
      setViewMonth(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
    }
  }, [open, value, today]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const startWeekday = (firstDay.getDay() + 6) % 7; // Mon = 0 .. Sun = 6
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const canGoPrev =
    year > today.getFullYear() || (year === today.getFullYear() && month > today.getMonth());

  const quickOptions = useMemo(() => {
    const todayOption = getNextWorkingDay(0);
    const tomorrowBase = new Date(today);
    tomorrowBase.setDate(tomorrowBase.getDate() + 1);
    if (tomorrowBase.getDay() === 0) tomorrowBase.setDate(tomorrowBase.getDate() + 1);
    if (toIso(tomorrowBase) === toIso(todayOption)) {
      tomorrowBase.setDate(tomorrowBase.getDate() + 1);
    }

    const nextMonday = new Date(today);
    const daysToMon = (8 - today.getDay()) % 7 || 7;
    nextMonday.setDate(nextMonday.getDate() + daysToMon);

    return [
      {
        label:
          toIso(todayOption) === todayIso
            ? isUk
              ? "Сьогодні"
              : "Today"
            : isUk
              ? "Пн"
              : "Mon",
        iso: toIso(todayOption),
      },
      { label: isUk ? "Завтра" : "Tomorrow", iso: toIso(tomorrowBase) },
      { label: isUk ? "Наступ. Пн" : "Next Mon", iso: toIso(nextMonday) },
    ].filter((opt, idx, arr) => arr.findIndex((x) => x.iso === opt.iso) === idx);
  }, [today, todayIso, isUk]);

  const cells: Array<{ iso: string; day: number; disabled: boolean; isSunday: boolean } | null> = [];
  for (let i = 0; i < startWeekday; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    const date = new Date(year, month, d);
    const iso = toIso(date);
    const isSunday = date.getDay() === 0;
    const isPast = iso < minDate;
    cells.push({ iso, day: d, disabled: isPast || isSunday, isSunday });
  }

  const displayValue = formatDisplayDate(value, isUk);

  return (
    <div ref={rootRef} className="relative">
      <button
        id={id}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={hasError}
        className={cn(
          "flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border bg-white px-4 py-3 text-left text-base shadow-[0_1px_2px_rgba(11,12,15,0.03)] transition-[border-color,box-shadow,background-color] duration-200 focus:outline-none sm:text-sm",
          hasError
            ? "border-danger ring-4 ring-danger/12"
            : open
              ? "border-brand ring-4 ring-brand/10"
              : "border-border-subtle/80 hover:border-brand/40"
        )}
      >
        <span className={cn("truncate", displayValue ? "font-medium text-ink" : "text-ink-placeholder")}>
          {displayValue || (isUk ? "Оберіть дату" : "Pick a date")}
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {value ? (
            <span
              role="button"
              tabIndex={-1}
              aria-label={isUk ? "Очистити дату" : "Clear date"}
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          ) : null}
          <span
            className={cn(
              "inline-flex h-6 w-6 items-center justify-center rounded-full transition-colors duration-200",
              open ? "bg-brand-soft text-brand" : "bg-surface-muted/80 text-ink-muted"
            )}
            aria-hidden="true"
          >
            <Calendar className="h-3.5 w-3.5" />
          </span>
        </span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={isUk ? "Календар вибору дати" : "Date picker calendar"}
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-40 origin-top rounded-2xl border border-border-subtle/90 bg-white/98 p-4 shadow-[0_24px_56px_-18px_rgba(5,22,63,0.24)] backdrop-blur-md animate-[popIn_240ms_cubic-bezier(0.16,1,0.3,1)] sm:left-auto sm:w-[312px]"
        >
          {/* Quick select pills */}
          <div className="mb-3 flex flex-wrap gap-1.5">
            {quickOptions.map((opt) => {
              const selected = value === opt.iso;
              return (
                <button
                  key={opt.iso}
                  type="button"
                  onClick={() => {
                    onChange(opt.iso);
                    setOpen(false);
                  }}
                  className={cn(
                    "cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
                    selected
                      ? "bg-brand text-white"
                      : "bg-surface-muted text-ink-secondary hover:bg-brand-soft hover:text-brand"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Month navigation */}
          <div className="mb-2.5 flex items-center justify-between px-1">
            <button
              type="button"
              disabled={!canGoPrev}
              onClick={() => setViewMonth(new Date(year, month - 1, 1))}
              aria-label={isUk ? "Попередній місяць" : "Previous month"}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <p className="text-sm font-semibold text-ink">
              {isUk ? MONTHS_UK[month] : MONTHS_EN[month]} {year}
            </p>
            <button
              type="button"
              onClick={() => setViewMonth(new Date(year, month + 1, 1))}
              aria-label={isUk ? "Наступний місяць" : "Next month"}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-muted"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Weekday labels */}
          <div className="mb-1 grid grid-cols-7 text-center">
            {(isUk ? WEEKDAYS_UK : WEEKDAYS_EN).map((wd, idx) => (
              <span
                key={wd}
                className={cn(
                  "py-1 text-[11px] font-medium",
                  idx === 6 ? "text-danger/60" : "text-ink-muted"
                )}
              >
                {wd}
              </span>
            ))}
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((cell, idx) => {
              if (!cell) return <span key={`empty-${idx}`} />;
              const isSelected = value === cell.iso;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={cell.disabled}
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                  title={cell.isSunday ? (isUk ? "Неділя — вихідний" : "Sunday — closed") : undefined}
                  className={cn(
                    "flex h-9 w-full items-center justify-center rounded-xl text-[0.8125rem] font-medium transition-[background-color,color,transform,box-shadow] duration-150",
                    cell.disabled
                      ? "cursor-not-allowed text-ink-placeholder/45 line-through decoration-ink-placeholder/25"
                      : isSelected
                        ? "cursor-pointer bg-brand text-white shadow-[0_6px_16px_-6px_rgba(11,99,246,0.65)] scale-[1.03]"
                        : isToday
                          ? "cursor-pointer bg-brand-soft text-brand ring-1 ring-brand/25 hover:bg-brand hover:text-white"
                          : "cursor-pointer text-ink hover:bg-brand-soft hover:text-brand active:scale-95"
                  )}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <p className="mt-2.5 border-t border-border-subtle/70 pt-2 text-center text-[11px] text-ink-muted">
            {isUk ? "Пн–Пт 09:00–17:30 · Сб 09:00–14:00 · Нд вихідний" : "Mon–Fri 09:00–17:30 · Sat 09:00–14:00"}
          </p>
        </div>
      ) : null}
    </div>
  );
}
