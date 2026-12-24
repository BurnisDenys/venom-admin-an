"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  FileText,
  Loader2,
  Search,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getInitials } from "@/lib/utils";

type SearchResponse = {
  doctors: {
    id: string;
    slug: string;
    fullName: string;
    shortRole: string;
    specialtyBadge: string;
    portraitUrl: string | null;
  }[];
  services: {
    id: string;
    slug: string;
    title: string;
    note: string;
    durationMin?: number;
  }[];
  posts: {
    id: string;
    slug: string;
    title: string;
    category: string;
    readTime: string;
  }[];
};

export function SiteSearch({
  locale = "uk",
  compact = false,
}: {
  locale?: "en" | "uk";
  compact?: boolean;
}) {
  const isUk = locale === "uk";
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResponse | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const closeSearch = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onGlobalKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      } else if (event.key === "Escape" && open) {
        event.preventDefault();
        closeSearch();
      }
    };
    document.addEventListener("keydown", onGlobalKey);
    return () => document.removeEventListener("keydown", onGlobalKey);
  }, [open, closeSearch]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const delay = query.trim() ? 180 : 0;

    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as SearchResponse;
          setResults(data);
        }
      } catch (err) {
        if ((err as { name?: string }).name !== "AbortError") {
          console.error(err);
        }
      } finally {
        setLoading(false);
      }
    }, delay);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  const hasResults =
    results &&
    (results.doctors.length > 0 || results.services.length > 0 || results.posts.length > 0);

  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-white text-ink transition-all duration-200 hover:border-brand/40 hover:bg-brand-soft/40 hover:text-brand active:scale-95"
          aria-label={isUk ? "Пошук по сайту" : "Search site"}
        >
          <Search className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-full border border-border-subtle bg-surface-subtle px-3.5 text-sm text-ink-muted transition-all duration-200 hover:border-brand/40 hover:bg-white hover:text-ink hover:shadow-xs"
          aria-label={isUk ? "Відкрити пошук по сайту" : "Open site search"}
        >
          <Search
            className="h-4 w-4 text-ink-muted transition-colors group-hover:text-brand"
            aria-hidden="true"
          />
          <span className="hidden xl:inline text-[0.85rem]">
            {isUk ? "Пошук..." : "Search..."}
          </span>
          <kbd className="hidden xl:inline-flex items-center rounded-md border border-border-subtle bg-white px-1.5 py-0.5 text-[10px] font-medium text-ink-placeholder">
            ⌘K
          </kbd>
        </button>
      )}

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex items-start justify-center p-3 pt-16 sm:p-6 sm:pt-20"
              role="dialog"
              aria-modal="true"
              aria-label={isUk ? "Пошук по сайту" : "Site search"}
            >
              <div
                className="fixed inset-0 bg-brand-navy/45 backdrop-blur-md animate-[fadeIn_180ms_ease-out]"
                onClick={closeSearch}
                aria-hidden="true"
              />

          <div className="relative z-10 flex max-h-[82svh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-border-subtle bg-white shadow-[0_28px_70px_-15px_rgba(5,22,63,0.38)] animate-[popIn_220ms_cubic-bezier(0.22,1,0.36,1)]">
            <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3.5 sm:px-5">
              <Search className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isUk
                    ? "Пошук лікаря, послуги чи статті..."
                    : "Search doctors, services, or articles..."
                }
                className="w-full bg-transparent text-[0.95rem] text-ink placeholder:text-ink-placeholder focus:outline-none sm:text-base"
              />
              {loading ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand" aria-hidden="true" />
              ) : null}
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="rounded-full px-2 py-1 text-xs font-medium text-ink-muted hover:bg-surface-muted hover:text-ink"
                >
                  {isUk ? "Очистити" : "Clear"}
                </button>
              ) : null}
              <button
                type="button"
                onClick={closeSearch}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border-subtle text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                aria-label={isUk ? "Закрити пошук" : "Close search"}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 sm:p-5">
              {!results ? (
                <div className="py-8 text-center text-sm text-ink-muted">
                  {isUk ? "Завантаження результатів..." : "Loading results..."}
                </div>
              ) : !hasResults ? (
                <div className="py-10 text-center">
                  <p className="text-sm font-medium text-ink">
                    {isUk ? "Нічого не знайдено" : "Nothing found"}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {isUk
                      ? "Спробуйте інший запит, наприклад: «УЗД», «кардіолог» або прізвище лікаря."
                      : "Try another query such as ultrasound, cardiology, or a doctor name."}
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {results.doctors.length > 0 ? (
                    <div>
                      <p className="mb-2.5 flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                        <UserRound className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                        {query.trim()
                          ? isUk
                            ? "Спеціалісти"
                            : "Specialists"
                          : isUk
                            ? "Популярні спеціалісти"
                            : "Featured specialists"}
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {results.doctors.map((doc) => (
                          <Link
                            key={doc.id}
                            href={`/doctors/${doc.slug}`}
                            onClick={closeSearch}
                            className="group flex items-center gap-3 rounded-2xl border border-border-subtle/80 bg-surface-subtle/60 p-2.5 transition-all duration-150 hover:border-brand/40 hover:bg-white hover:shadow-xs"
                          >
                            {doc.portraitUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={doc.portraitUrl}
                                alt={doc.fullName}
                                className="h-11 w-11 shrink-0 rounded-xl object-cover object-top"
                              />
                            ) : (
                              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-xs font-semibold text-brand">
                                {getInitials(doc.fullName)}
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-ink group-hover:text-brand">
                                {doc.fullName}
                              </p>
                              <p className="truncate text-xs text-ink-muted">{doc.shortRole}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {results.services.length > 0 ? (
                    <div>
                      <p className="mb-2.5 flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                        <Stethoscope className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                        {query.trim()
                          ? isUk
                            ? "Послуги та обстеження"
                            : "Services"
                          : isUk
                            ? "Основні послуги"
                            : "Core services"}
                      </p>
                      <div className="space-y-1.5">
                        {results.services.map((svc) => (
                          <Link
                            key={svc.id}
                            href={`/services/${svc.slug}`}
                            onClick={closeSearch}
                            className="group flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-surface-muted"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-ink group-hover:text-brand">
                                {svc.title}
                              </p>
                              <p className="truncate text-xs text-ink-muted">{svc.note}</p>
                            </div>
                            <ArrowRight
                              className="h-4 w-4 shrink-0 text-ink-placeholder transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
                              aria-hidden="true"
                            />
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {results.posts.length > 0 ? (
                    <div>
                      <p className="mb-2.5 flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                        <FileText className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                        {isUk ? "Статті блогу" : "Blog articles"}
                      </p>
                      <div className="space-y-1.5">
                        {results.posts.map((post) => (
                          <Link
                            key={post.id}
                            href={`/blog/${post.slug}`}
                            onClick={closeSearch}
                            className="group flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-surface-muted"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-ink group-hover:text-brand">
                                {post.title}
                              </p>
                              <p className="text-xs text-ink-muted">
                                {post.category} · {post.readTime}
                              </p>
                            </div>
                            <ArrowRight
                              className="h-4 w-4 shrink-0 text-ink-placeholder transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
                              aria-hidden="true"
                            />
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>,
            document.body
          )
        : null}
    </>
  );
}
