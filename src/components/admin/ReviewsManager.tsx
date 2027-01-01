"use client";

import {
  Check,
  ExternalLink,
  Link2,
  MessageSquarePlus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { GoogleAvatar, GoogleMark } from "@/components/ui/GoogleAvatar";
import { showAdminToast } from "@/lib/admin-toast";
import type { PatientReview, ReviewSource, ReviewStatus } from "@/lib/types";
import { cn, formatShortDate } from "@/lib/utils";

const STATUS_TABS: Array<{ value: ReviewStatus | "all"; label: string }> = [
  { value: "all", label: "Усі" },
  { value: "pending", label: "Очікують" },
  { value: "approved", label: "Опубліковані" },
  { value: "rejected", label: "Відхилені" },
];

const STATUS_LABELS: Record<ReviewStatus, string> = {
  pending: "Очікує перевірки",
  approved: "Опубліковано",
  rejected: "Відхилено",
};

const STATUS_STYLES: Record<ReviewStatus, string> = {
  pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  approved: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  rejected: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
};

const SOURCE_LABELS: Record<ReviewSource, string> = {
  site_form: "З сайту",
  google_seed: "Google Карти",
  manual_admin: "Додано вручну",
};

export function ReviewsManager({
  initialReviews,
  canWrite,
}: {
  initialReviews: PatientReview[];
  canWrite: boolean;
}) {
  const [reviews, setReviews] = useState<PatientReview[]>(initialReviews);
  const [statusFilter, setStatusFilter] = useState<ReviewStatus | "all">("all");
  const [ratingFilter, setRatingFilter] = useState<number | "all">("all");
  const [sourceFilter, setSourceFilter] = useState<ReviewSource | "all">("all");
  const [query, setQuery] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Manual create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [serviceLabel, setServiceLabel] = useState("");
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState("");
  const [googleMapsUrl, setGoogleMapsUrl] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [creating, setCreating] = useState(false);

  // Inline Google account link edit
  const [editingUrlId, setEditingUrlId] = useState<string | null>(null);
  const [editingUrlValue, setEditingUrlValue] = useState("");
  const [editingAvatarValue, setEditingAvatarValue] = useState("");

  const counts = useMemo(() => {
    const map: Record<ReviewStatus | "all", number> = {
      all: reviews.length,
      pending: 0,
      approved: 0,
      rejected: 0,
    };
    for (const r of reviews) {
      map[r.status] = (map[r.status] ?? 0) + 1;
    }
    return map;
  }, [reviews]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reviews.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (ratingFilter !== "all" && r.rating !== ratingFilter) return false;
      if (sourceFilter !== "all" && r.source !== sourceFilter) return false;
      if (q) {
        const hay = `${r.authorName} ${r.serviceLabel} ${r.quote}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reviews, statusFilter, ratingFilter, sourceFilter, query]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/reviews");
      if (res.ok) {
        const data = (await res.json()) as { reviews: PatientReview[] };
        setReviews(data.reviews);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleStatusChange = async (id: string, status: ReviewStatus) => {
    setSavingId(id);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json().catch(() => null)) as { review?: PatientReview; error?: string } | null;
      if (!res.ok || !data?.review) {
        setNotice(data?.error || "Не вдалося оновити статус.");
        return;
      }
      setReviews((prev) => prev.map((r) => (r.id === id ? data.review! : r)));
      showAdminToast(status === "approved" ? "Відгук опубліковано" : "Статус відгуку оновлено");
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Видалити цей відгук назавжди?")) return;
    setSavingId(id);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, { method: "DELETE" });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== id));
      } else {
        setNotice("Не вдалося видалити відгук.");
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveGoogleAccount = async (id: string) => {
    setSavingId(id);
    setNotice(null);
    const trimmedUrl = editingUrlValue.trim();
    const trimmedAvatar = editingAvatarValue.trim();
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          googleMapsUrl: trimmedUrl,
          avatarUrl: trimmedAvatar,
          ...(trimmedUrl ? { source: "google_seed" as ReviewSource } : {}),
        }),
      });
      const data = (await res.json().catch(() => null)) as { review?: PatientReview; error?: string } | null;
      if (!res.ok || !data?.review) {
        setNotice(data?.error || "Не вдалося зберегти прив'язку Google-акаунту.");
        return;
      }
      setReviews((prev) => prev.map((r) => (r.id === id ? data.review! : r)));
      setEditingUrlId(null);
      setEditingUrlValue("");
      setEditingAvatarValue("");
      showAdminToast("Google-акаунт прив'язано");
    } finally {
      setSavingId(null);
    }
  };

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!authorName.trim() || !quote.trim()) return;
    setCreating(true);
    setNotice(null);
    const trimmedUrl = googleMapsUrl.trim();
    const trimmedAvatar = avatarUrl.trim();
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: authorName.trim(),
          serviceLabel: serviceLabel.trim(),
          rating,
          quote: quote.trim(),
          googleMapsUrl: trimmedUrl || undefined,
          avatarUrl: trimmedAvatar || undefined,
          status: "approved",
          source: trimmedUrl ? "google_seed" : "manual_admin",
        }),
      });
      const data = (await res.json().catch(() => null)) as { review?: PatientReview; error?: string } | null;
      if (!res.ok || !data?.review) {
        setNotice(data?.error || "Не вдалося додати відгук.");
        return;
      }
      setReviews((prev) => [data.review!, ...prev]);
      showAdminToast("Відгук додано та опубліковано");
      setCreateOpen(false);
      setAuthorName("");
      setServiceLabel("");
      setRating(5);
      setQuote("");
      setGoogleMapsUrl("");
      setAvatarUrl("");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Відгуки пацієнтів</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Модерація, фільтрація та публікація відгуків на головній сторінці.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border-subtle bg-white px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-subtle disabled:opacity-60"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
            <span>Оновити</span>
          </button>

          {canWrite ? (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              <span>Додати відгук</span>
            </button>
          ) : null}
        </div>
      </div>

      {notice ? (
        <div className="rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger">
          {notice}
        </div>
      ) : null}

      {/* Filter Bar */}
      <div className="rounded-3xl border border-border-subtle bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  active
                    ? "bg-ink text-white"
                    : "bg-surface-subtle text-ink-secondary hover:bg-surface-muted hover:text-ink"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[11px]",
                    active ? "bg-white/20 text-white" : "bg-white text-ink-muted"
                  )}
                >
                  {counts[tab.value]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Пошук за автором, послугою чи текстом..."
              className="w-full rounded-xl border border-border-subtle bg-surface-subtle py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-placeholder focus:border-brand focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={ratingFilter}
            onChange={(e) =>
              setRatingFilter(e.target.value === "all" ? "all" : Number(e.target.value))
            }
            aria-label="Фільтр за оцінкою"
            className="rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
          >
            <option value="all">Усі оцінки</option>
            <option value="5">5 зірок</option>
            <option value="4">4 зірки</option>
            <option value="3">3 зірки</option>
            <option value="2">2 зірки</option>
            <option value="1">1 зірка</option>
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as ReviewSource | "all")}
            aria-label="Фільтр за джерелом"
            className="rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
          >
            <option value="all">Усі джерела</option>
            <option value="site_form">З сайту</option>
            <option value="google_seed">Google Карти</option>
            <option value="manual_admin">Додано вручну</option>
          </select>
        </div>
      </div>

      {/* Reviews List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border-subtle bg-white p-10 text-center">
          <p className="text-sm font-medium text-ink">Відгуків за цими фільтрами не знайдено.</p>
          <p className="mt-1 text-xs text-ink-muted">
            Спробуйте змінити статус, оцінку або пошуковий запит.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((review) => {
            const busy = savingId === review.id;
            return (
              <article
                key={review.id}
                className="flex flex-col justify-between rounded-3xl border border-border-subtle bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <GoogleAvatar
                        authorName={review.authorName}
                        avatarUrl={review.avatarUrl}
                        size="sm"
                      />
                      <div>
                        <p className="text-sm font-semibold text-ink">{review.authorName}</p>
                        <p className="text-xs text-ink-muted">{review.serviceLabel}</p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                        STATUS_STYLES[review.status]
                      )}
                    >
                      {STATUS_LABELS[review.status]}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={cn(
                            "h-4 w-4",
                            idx < review.rating ? "fill-brand text-brand" : "text-border-subtle"
                          )}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] text-ink-muted">
                      {SOURCE_LABELS[review.source]} · {formatShortDate(review.createdAt)}
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-ink">
                    &ldquo;{review.quote}&rdquo;
                  </p>

                  {canWrite ? (
                    editingUrlId === review.id ? (
                      <div className="mt-3 space-y-2 rounded-2xl border border-border-subtle bg-surface-subtle p-3">
                        <p className="text-[11px] font-semibold text-ink">Прив&apos;язка Google-акаунту</p>
                        <input
                          type="url"
                          value={editingUrlValue}
                          onChange={(e) => setEditingUrlValue(e.target.value)}
                          placeholder="Посилання на профіль Google: https://www.google.com/maps/contrib/..."
                          className="w-full rounded-xl border border-border-subtle bg-white px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                        />
                        <input
                          type="url"
                          value={editingAvatarValue}
                          onChange={(e) => setEditingAvatarValue(e.target.value)}
                          placeholder="URL фото профілю Google (https://lh3.googleusercontent.com/...)"
                          className="w-full rounded-xl border border-border-subtle bg-white px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUrlId(null);
                              setEditingUrlValue("");
                              setEditingAvatarValue("");
                            }}
                            className="cursor-pointer rounded-full border border-border-subtle bg-white px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-surface-muted"
                          >
                            Скасувати
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleSaveGoogleAccount(review.id)}
                            className="cursor-pointer rounded-full bg-brand px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
                          >
                            Зберегти
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-surface-subtle px-3 py-2 text-xs">
                        {review.googleMapsUrl ? (
                          <a
                            href={review.googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink hover:text-brand"
                          >
                            <GoogleMark className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">Google-акаунт прив&apos;язано</span>
                            <ExternalLink className="h-3 w-3 shrink-0 text-ink-muted" />
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-ink-muted">
                            <Link2 className="h-3.5 w-3.5 shrink-0" />
                            <span>Google-акаунт не прив&apos;язано</span>
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingUrlId(review.id);
                            setEditingUrlValue(review.googleMapsUrl ?? "");
                            setEditingAvatarValue(review.avatarUrl ?? "");
                          }}
                          className="shrink-0 cursor-pointer font-semibold text-brand hover:underline"
                        >
                          {review.googleMapsUrl || review.avatarUrl ? "Змінити" : "Прив'язати"}
                        </button>
                      </div>
                    )
                  ) : null}
                </div>

                {canWrite ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle/70 pt-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {review.status !== "approved" ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusChange(review.id, "approved")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Опублікувати</span>
                        </button>
                      ) : null}

                      {review.status !== "rejected" ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusChange(review.id, "rejected")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-subtle bg-white px-3.5 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink disabled:opacity-60"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Відхилити</span>
                        </button>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(review.id)}
                      aria-label={`Видалити відгук від ${review.authorName}`}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-danger transition-colors hover:bg-danger/10 disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Видалити</span>
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {/* Manual Create Review Modal */}
      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Закрити"
            onClick={() => setCreateOpen(false)}
            className="absolute inset-0 bg-brand-navy/50 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-ink">Додати відгук вручну</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-surface-subtle text-ink-secondary hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <div className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-surface-subtle p-3">
                <GoogleAvatar
                  authorName={authorName || "Г"}
                  avatarUrl={avatarUrl}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {authorName.trim() || "Попередній перегляд акаунту"}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {avatarUrl.trim() ? "Фото профілю Google" : "Стандартна іконка Google"}
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Оцінка</label>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="cursor-pointer p-1"
                    >
                      <Star
                        className={cn(
                          "h-5 w-5",
                          star <= rating ? "fill-brand text-brand" : "text-border-subtle"
                        )}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Ім&apos;я автора</label>
                <input
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Наприклад, Ірина С."
                  className="w-full rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Послуга / напрямок</label>
                <input
                  type="text"
                  value={serviceLabel}
                  onChange={(e) => setServiceLabel(e.target.value)}
                  placeholder="Наприклад, УЗД судин"
                  className="w-full rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Текст відгуку</label>
                <textarea
                  rows={3}
                  required
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  placeholder="Введіть текст відгуку..."
                  className="w-full resize-none rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Посилання на профіль Google (Google Maps)
                </label>
                <input
                  type="url"
                  value={googleMapsUrl}
                  onChange={(e) => setGoogleMapsUrl(e.target.value)}
                  placeholder="https://www.google.com/maps/contrib/..."
                  className="w-full rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  URL фото профілю Google <span className="font-normal text-ink-muted">(необов&apos;язково)</span>
                </label>
                <input
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://lh3.googleusercontent.com/..."
                  className="w-full rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="cursor-pointer rounded-full border border-border-subtle px-4 py-2 text-xs font-semibold text-ink-secondary hover:bg-surface-subtle"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="cursor-pointer rounded-full bg-brand px-5 py-2 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
                >
                  {creating ? "Зберігаємо..." : "Опублікувати"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
