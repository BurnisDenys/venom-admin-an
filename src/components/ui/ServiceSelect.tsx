"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type SelectOption = {
  value: string;
  label: string;
  meta?: string;
};

type ServiceSelectProps = {
  id?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
};

export function ServiceSelect({
  id,
  value,
  options,
  onChange,
  placeholder = "Оберіть варіант",
  ariaLabel,
}: ServiceSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value) ?? null;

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

  const listboxId = id ? `${id}-listbox` : "service-select-listbox";

  return (
    <div ref={rootRef} className="relative">
      <button
        id={id}
        type="button"
        role="combobox"
        aria-controls={listboxId}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border bg-white px-4 py-3 text-left text-base shadow-[0_1px_2px_rgba(11,12,15,0.03)] transition-[border-color,box-shadow,background-color] duration-200 focus:outline-none sm:text-sm",
          open
            ? "border-brand ring-4 ring-brand/10"
            : "border-border-subtle/80 hover:border-brand/40"
        )}
      >
        <span className={cn("truncate", selected ? "font-medium text-ink" : "text-ink-placeholder")}>
          {selected ? selected.label : placeholder}
        </span>
        <span
          className={cn(
            "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors duration-200",
            open ? "bg-brand-soft text-brand" : "bg-surface-muted/80 text-ink-muted"
          )}
          aria-hidden="true"
        >
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              open && "rotate-180"
            )}
          />
        </span>
      </button>

      {open ? (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-40 max-h-72 origin-top overflow-y-auto rounded-2xl border border-border-subtle/90 bg-white/98 p-1.5 shadow-[0_24px_56px_-18px_rgba(5,22,63,0.24)] backdrop-blur-md animate-[popIn_240ms_cubic-bezier(0.16,1,0.3,1)] [scrollbar-width:thin]"
        >
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex min-h-[42px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition-[background-color,color,transform] duration-150 active:scale-[0.99]",
                  isSelected
                    ? "bg-brand-soft font-medium text-brand"
                    : "text-ink hover:bg-surface-muted"
                )}
              >
                <span className="truncate">{option.label}</span>
                <span className="flex shrink-0 items-center gap-2">
                  {option.meta ? (
                    <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-normal text-ink-muted">
                      {option.meta}
                    </span>
                  ) : null}
                  {isSelected ? (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white">
                      <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
