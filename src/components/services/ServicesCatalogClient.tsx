"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Clock, Search, X } from "lucide-react";
import { ServiceIcon } from "@/components/services/ServiceIcon";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import type { LocalizedService } from "@/lib/home-uk";
import {
  pluralizeServicesUk,
  scoreServiceMatch,
  tokenizeQuery,
} from "@/lib/service-search";
import type { ServiceCategory, ServiceCategorySlug } from "@/lib/types";
import { cn } from "@/lib/utils";

const QUICK_SEARCH_CHIPS = [
  "УЗД",
  "Варикоз",
  "Серце",
  "Чекап",
  "Суглоби",
  "Гінекологія",
  "Компресія",
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightText({ text, tokens }: { text: string; tokens: string[] }) {
  const validTokens = tokens.filter((t) => t.length >= 2);
  if (validTokens.length === 0) return <>{text}</>;

  const pattern = new RegExp(`(${validTokens.map(escapeRegExp).join("|")})`, "gi");
  const parts = text.split(pattern);

  return (
    <>
      {parts.map((part, idx) =>
        idx % 2 === 1 ? (
          <mark
            key={idx}
            className="rounded bg-brand-soft px-0.5 text-brand font-medium"
          >
            {part}
          </mark>
        ) : (
          <Fragment key={idx}>{part}</Fragment>
        )
      )}
    </>
  );
}

type ServicesCatalogClientProps = {
  categories: ServiceCategory[];
  services: LocalizedService[];
  initialQuery?: string;
};

export function ServicesCatalogClient({
  categories,
  services,
  initialQuery = "",
}: ServicesCatalogClientProps) {
  const [activeCategory, setActiveCategory] = useState<ServiceCategorySlug | "all">("all");
  const [query, setQuery] = useState(initialQuery);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/") return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const categoryMap = useMemo(() => {
    const map = new Map<ServiceCategorySlug, ServiceCategory>();
    for (const cat of categories) {
      map.set(cat.slug, cat);
    }
    return map;
  }, [categories]);

  const tokens = useMemo(() => tokenizeQuery(query), [query]);
  const hasQuery = tokens.length > 0;

  const scoredByCategory = useMemo(() => {
    const map = new Map<ServiceCategorySlug, { service: LocalizedService; score: number }[]>();

    for (const cat of categories) {
      map.set(cat.slug, []);
    }

    for (const s of services) {
      const cat = categoryMap.get(s.category);
      const score = hasQuery ? scoreServiceMatch(s, query, cat) : 1;
      if (score > 0) {
        const list = map.get(s.category) ?? [];
        list.push({ service: s, score });
        map.set(s.category, list);
      }
    }

    if (hasQuery) {
      for (const [slug, list] of map.entries()) {
        list.sort((a, b) => b.score - a.score);
        map.set(slug, list);
      }
    }

    return map;
  }, [categories, services, categoryMap, hasQuery, query]);

  const totalCountsByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of services) {
      map.set(s.category, (map.get(s.category) ?? 0) + 1);
    }
    return map;
  }, [services]);

  const allQueryMatchesCount = useMemo(() => {
    let total = 0;
    for (const list of scoredByCategory.values()) {
      total += list.length;
    }
    return total;
  }, [scoredByCategory]);

  const filteredGroups = useMemo(() => {
    const groups = categories
      .filter((cat) => activeCategory === "all" || cat.slug === activeCategory)
      .map((cat) => {
        const matched = scoredByCategory.get(cat.slug) ?? [];
        return {
          category: cat,
          items: matched.map((m) => m.service),
          topScore: matched[0]?.score ?? 0,
        };
      })
      .filter((group) => group.items.length > 0);

    if (hasQuery) {
      groups.sort((a, b) => b.topScore - a.topScore);
    }

    return groups;
  }, [categories, activeCategory, scoredByCategory, hasQuery]);

  const totalMatches = useMemo(
    () => filteredGroups.reduce((sum, g) => sum + g.items.length, 0),
    [filteredGroups]
  );

  return (
    <div className="mt-8">
      {/* Search + Category Pills */}
      <div className="rounded-3xl border border-border-subtle bg-white p-4 shadow-xs sm:p-5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                if (query) {
                  setQuery("");
                } else {
                  inputRef.current?.blur();
                }
              }
            }}
            placeholder="Пошук послуги (наприклад: УЗД вен, ЕКГ, PRP, чекап, лазер)..."
            aria-label="Пошук послуги"
            className="w-full rounded-full border border-border-subtle bg-surface-subtle py-2.5 pl-11 pr-14 text-sm text-ink placeholder:text-ink-placeholder focus:border-brand focus:bg-white focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label="Очистити пошук"
              className="absolute right-3 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd
              className="pointer-events-none absolute right-3.5 top-1/2 hidden -translate-y-1/2 items-center rounded-md border border-border-subtle bg-white px-1.5 py-0.5 text-[10px] font-medium text-ink-placeholder sm:inline-flex"
              aria-hidden="true"
            >
              /
            </kbd>
          )}
        </div>

        {/* Quick Search Chips or Live Result Summary */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          {hasQuery ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <span>
                Знайдено:{" "}
                <strong className="font-semibold text-ink tabular-nums">{totalMatches}</strong>{" "}
                {pluralizeServicesUk(totalMatches)}
                {activeCategory !== "all" && allQueryMatchesCount > totalMatches ? (
                  <>
                    {" "}
                    у цій категорії (всього{" "}
                    <button
                      type="button"
                      onClick={() => setActiveCategory("all")}
                      className="font-medium text-brand underline decoration-brand/40 underline-offset-2 hover:text-brand-dark cursor-pointer"
                    >
                      {allQueryMatchesCount} в усіх
                    </button>
                    )
                  </>
                ) : null}
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-medium text-ink-muted">Популярне:</span>
              {QUICK_SEARCH_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQuery(chip)}
                  className="rounded-full border border-border-subtle bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary transition-colors hover:border-brand/40 hover:bg-brand-soft/50 hover:text-brand cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}
        </div>

        <div
          className="mt-3.5 flex items-center gap-2 overflow-x-auto overscroll-x-contain pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label="Категорії послуг"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "all"}
            onClick={() => setActiveCategory("all")}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer sm:text-[0.8125rem]",
              activeCategory === "all"
                ? "bg-ink text-white"
                : "bg-surface-subtle text-ink-secondary hover:bg-surface-muted hover:text-ink"
            )}
          >
            <span>Усі послуги</span>
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                activeCategory === "all"
                  ? "bg-white/20 text-white"
                  : "bg-white text-ink-muted"
              )}
            >
              {hasQuery ? allQueryMatchesCount : services.length}
            </span>
          </button>

          {categories.map((cat) => {
            const totalCount = totalCountsByCategory.get(cat.slug) ?? 0;
            if (totalCount === 0) return null;
            const matchCount = hasQuery ? (scoredByCategory.get(cat.slug)?.length ?? 0) : totalCount;
            const isSelected = activeCategory === cat.slug;
            const isDimmed = hasQuery && matchCount === 0 && !isSelected;

            return (
              <button
                key={cat.slug}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveCategory(cat.slug)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer sm:text-[0.8125rem]",
                  isSelected
                    ? "bg-brand text-white shadow-xs"
                    : isDimmed
                      ? "bg-surface-subtle/60 text-ink-placeholder hover:bg-surface-muted hover:text-ink-secondary"
                      : "bg-surface-subtle text-ink-secondary hover:bg-surface-muted hover:text-ink"
                )}
              >
                <span>{cat.shortTitle || cat.title}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                    isSelected ? "bg-white/20 text-white" : "bg-white text-ink-muted"
                  )}
                >
                  {matchCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      {totalMatches === 0 ? (
        <div className="mt-10 rounded-3xl border border-border-subtle bg-white p-10 text-center">
          <p className="text-base font-medium text-ink">Послуг за вашим запитом не знайдено</p>
          <p className="mt-1 text-sm text-ink-muted">
            {activeCategory !== "all" && allQueryMatchesCount > 0
              ? `У вибраній категорії збігів немає, але знайдено ${allQueryMatchesCount} ${pluralizeServicesUk(allQueryMatchesCount)} в інших категоріях.`
              : "Спробуйте інше ключове слово або оберіть категорію «Усі послуги»."}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {activeCategory !== "all" && allQueryMatchesCount > 0 ? (
              <button
                type="button"
                onClick={() => setActiveCategory("all")}
                className="inline-flex items-center rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-dark transition-colors cursor-pointer"
              >
                Показати в усіх категоріях ({allQueryMatchesCount})
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveCategory("all");
              }}
              className="inline-flex items-center rounded-full bg-brand-soft px-4 py-2 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors cursor-pointer"
            >
              Скинути фільтри
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-10 space-y-10">
          {filteredGroups.map(({ category, items }) => (
            <div key={category.slug} id={category.slug} className="scroll-mt-24">
              <ScrollReveal className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-border-subtle pb-3">
                <div>
                  <h3 className="text-xl font-medium tracking-tight text-ink sm:text-2xl">
                    {category.title}
                  </h3>
                  <p className="mt-0.5 text-sm text-ink-muted">{category.summary}</p>
                </div>
                <span className="text-xs font-medium text-ink-muted tabular-nums">
                  {items.length} {pluralizeServicesUk(items.length)}
                </span>
              </ScrollReveal>

              <div className="grid gap-3 sm:grid-cols-2">
                {items.map((service) => (
                  <Link
                    key={service.id}
                    href={`/services/${service.slug}`}
                    className="group flex h-full items-start justify-between gap-4 rounded-2xl border border-border-subtle bg-white p-4 transition-colors duration-200 hover:border-brand/35 hover:bg-surface-subtle/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:p-5"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      {service.icon !== "none" ? (
                        <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                          <ServiceIcon name={service.icon} className="h-4 w-4" />
                        </span>
                      ) : null}
                      <div className="min-w-0">
                        <h4 className="text-[0.95rem] font-medium leading-snug text-ink transition-colors group-hover:text-brand sm:text-base">
                          <HighlightText text={service.title} tokens={tokens} />
                        </h4>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted sm:text-[0.8125rem]">
                          <HighlightText text={service.note} tokens={tokens} />
                        </p>
                        {service.durationMin ? (
                          <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {service.durationMin} хв
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end justify-between self-stretch text-right">
                      <span className="whitespace-nowrap rounded-full bg-surface-subtle px-3 py-1 text-xs font-semibold text-ink tabular-nums group-hover:bg-brand-soft group-hover:text-brand transition-colors sm:text-[0.8125rem]">
                        {service.priceLabel}
                      </span>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand">
                        <span className="hidden sm:inline">Детальніше</span>
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
