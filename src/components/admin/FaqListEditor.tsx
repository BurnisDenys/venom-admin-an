"use client";

import { ChevronDown, ChevronUp, HelpCircle, Plus, Trash2 } from "lucide-react";
import type { FaqItem } from "@/lib/types";

type FaqListEditorProps = {
  items: FaqItem[];
  onChange: (items: FaqItem[]) => void;
  title?: string;
  description?: string;
  addLabel?: string;
  emptyText?: string;
};

export function FaqListEditor({
  items,
  onChange,
  title = "Поширені питання (FAQ)",
  description,
  addLabel = "Додати питання",
  emptyText = "Питань ще не додано. Натисніть «Додати питання», щоб створити перше.",
}: FaqListEditorProps) {
  const handleAdd = () => {
    onChange([...items, { question: "", answer: "" }]);
  };

  const handleUpdate = (index: number, field: keyof FaqItem, value: string) => {
    const next = items.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item
    );
    onChange(next);
  };

  const handleRemove = (index: number) => {
    onChange(items.filter((_, idx) => idx !== index));
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
            <HelpCircle className="h-4 w-4 text-brand" aria-hidden="true" />
            {title}
          </p>
          {description ? (
            <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e4e7ec] bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-brand hover:text-brand"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {addLabel}
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d0d5dd] bg-[#f8fafc] px-4 py-4 text-center text-xs text-ink-muted">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, index) => (
            <div
              key={index}
              className="rounded-2xl border border-[#e4e7ec] bg-[#f8fafc] p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted ring-1 ring-[#e4e7ec]">
                  Питання #{index + 1}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleMove(index, -1)}
                    disabled={index === 0}
                    aria-label="Перемістити вгору"
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#e4e7ec] bg-white text-ink-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(index, 1)}
                    disabled={index === items.length - 1}
                    aria-label="Перемістити вниз"
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#e4e7ec] bg-white text-ink-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(index)}
                    aria-label="Видалити питання"
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#e4e7ec] bg-white text-rose-500 transition-colors hover:border-rose-200 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={item.question}
                onChange={(e) => handleUpdate(index, "question", e.target.value)}
                placeholder="Введіть питання..."
                className="h-9.5 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm text-ink outline-none focus:border-brand"
              />

              <textarea
                rows={2}
                value={item.answer}
                onChange={(e) => handleUpdate(index, "answer", e.target.value)}
                placeholder="Введіть відповідь..."
                className="w-full rounded-xl border border-[#e4e7ec] bg-white p-2.5 text-sm text-ink outline-none focus:border-brand"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
