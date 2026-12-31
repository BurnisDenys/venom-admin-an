"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Clock, Search, X } from "lucide-react";
import { ServiceIcon } from "@/components/services/ServiceIcon";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import type { LocalizedService } from "@/lib/home-uk";
import type { ServiceCategory, ServiceCategorySlug } from "@/lib/types";
import { cn } from "@/lib/utils";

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

  const countsByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of services) {
      map.set(s.category, (map.get(s.category) ?? 0) + 1);
    }
    return map;
  }, [services]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories
      .filter((cat) => activeCategory === "all" || cat.slug === activeCategory)
      .map((cat) => {
        const items = services.filter((s) => {
          if (s.category !== cat.slug) return false;
          if (!q) return true;
          return (
            s.title.toLowerCase().includes(q) ||
            s.note.toLowerCase().includes(q) ||
            s.priceLabel.toLowerCase().includes(q)
          );
        });
        return { category: cat, items };
      })
      .filter((group) => group.items.length > 0);
  }, [categories, services, activeCategory, query]);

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
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Пошук послуги (наприклад: УЗД, ЕКГ, PRP, чекап, лазер)..."
            aria-label="Пошук послуги"
            className="w-full rounded-full border border-border-subtle bg-surface-subtle py-2.5 pl-11 pr-10 text-sm text-ink placeholder:text-ink-placeholder focus:border-brand focus:bg-white focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Очистити пошук"
              className="absolute right-3 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <div
          className="mt-4 flex items-center gap-2 overflow-x-auto overscroll-x-contain pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
              {services.length}
            </span>
          </button>

          {categories.map((cat) => {
            const count = countsByCategory.get(cat.slug) ?? 0;
            if (count === 0) return null;
            const isSelected = activeCategory === cat.slug;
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
                  {count}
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
            Спробуйте інше ключове слово або оберіть категорію «Усі послуги».
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveCategory("all");
            }}
            className="mt-4 inline-flex items-center rounded-full bg-brand-soft px-4 py-2 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors cursor-pointer"
          >
            Скинути фільтри
          </button>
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
                  {items.length}{" "}
                  {items.length === 1 ? "послуга" : items.length < 5 ? "послуги" : "послуг"}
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
                          {service.title}
                        </h4>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted sm:text-[0.8125rem]">
                          {service.note}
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
