"use client";

import {
  ExternalLink,
  MessageSquarePlus,
  Pencil,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useRef, useState, type FormEvent } from "react";
import {
  GoogleAvatar,
  GoogleMark,
  pickRandomGoogleAvatarColor,
} from "@/components/ui/GoogleAvatar";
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
  const [notice, setNotice] = useState<string | null>(null);

  // Manual create / edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState("");
  const [serviceLabel, setServiceLabel] = useState("");
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState("");
  const [googleMapsUrl, setGoogleMapsUrl] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarBg, setAvatarBg] = useState("#1a73e8");
  const [submittingModal, setSubmittingModal] = useState(false);
  const lastColorLenRef = useRef(0);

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

  const openCreateModal = () => {
    setEditingReviewId(null);
    setAuthorName("");
    setServiceLabel("");
    setRating(5);
    setQuote("");
    setGoogleMapsUrl("");
    setAvatarUrl("");
    setAvatarBg(pickRandomGoogleAvatarColor());
    lastColorLenRef.current = 0;
    setNotice(null);
    setModalOpen(true);
  };

  const openEditModal = (review: PatientReview) => {
    setEditingReviewId(review.id);
    setAuthorName(review.authorName);
    setServiceLabel(review.serviceLabel === "Пацієнт клініки" ? "" : review.serviceLabel);
    setRating(review.rating);
    setQuote(review.quote);
    setGoogleMapsUrl(review.googleMapsUrl ?? "");
    setAvatarUrl(review.avatarUrl ?? "");
    setAvatarBg(
      review.avatarBg?.startsWith("#") ? review.avatarBg : pickRandomGoogleAvatarColor()
    );
    lastColorLenRef.current = review.authorName.length;
    setNotice(null);
    setModalOpen(true);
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

  const handleSaveModal = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!authorName.trim() || !quote.trim()) return;
    setSubmittingModal(true);
    setNotice(null);
    const trimmedUrl = googleMapsUrl.trim();
    const trimmedAvatar = avatarUrl.trim();

    try {
      if (editingReviewId) {
        const res = await fetch(`/api/admin/reviews/${editingReviewId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            authorName: authorName.trim(),
            serviceLabel: serviceLabel.trim(),
            rating,
            quote: quote.trim(),
            googleMapsUrl: trimmedUrl,
            avatarUrl: trimmedAvatar,
            avatarBg,
          }),
        });
        const data = (await res.json().catch(() => null)) as { review?: PatientReview; error?: string } | null;
        if (!res.ok || !data?.review) {
          setNotice(data?.error || "Не вдалося оновити відгук.");
          return;
        }
        setReviews((prev) => prev.map((r) => (r.id === editingReviewId ? data.review! : r)));
        showAdminToast("Відгук оновлено");
      } else {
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
            avatarBg,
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
        showAdminToast("Відгук додано");
      }
      setModalOpen(false);
    } finally {
      setSubmittingModal(false);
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

        {canWrite ? (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>Додати відгук</span>
          </button>
        ) : null}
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
                className={cn(
                  "flex flex-col justify-between rounded-3xl border border-border-subtle bg-white p-5 shadow-xs transition-all",
                  review.status !== "approved" && "bg-[#f8fafc] opacity-60"
                )}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <GoogleAvatar
                        authorName={review.authorName}
                        avatarUrl={review.avatarUrl}
                        avatarBg={review.avatarBg}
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

                  {review.googleMapsUrl ? (
                    <a
                      href={review.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline"
                    >
                      <GoogleMark className="h-3.5 w-3.5 shrink-0" />
                      <span>Переглянути відгук у Google</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ) : null}
                </div>

                {canWrite ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle/70 pt-3.5">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        role="switch"
                        disabled={busy}
                        aria-checked={review.status === "approved"}
                        aria-label={`Публікація відгуку ${review.authorName}`}
                        title={review.status === "approved" ? "Опубліковано на сайті" : "Приховано на сайті"}
                        onClick={() =>
                          handleStatusChange(
                            review.id,
                            review.status === "approved" ? "rejected" : "approved"
                          )
                        }
                        className={cn(
                          "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-50",
                          review.status === "approved" ? "bg-brand" : "bg-slate-200"
                        )}
                      >
                        <span
                          className={cn(
                            "inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform",
                            review.status === "approved" ? "translate-x-4.5" : "translate-x-1"
                          )}
                        />
                      </button>
                      <span className="text-xs font-medium text-ink-secondary">
                        {review.status === "approved" ? "Активний" : "Неактивний"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => openEditModal(review)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border-subtle bg-white px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink disabled:opacity-60"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Редагувати</span>
                      </button>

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
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {/* Improved Create / Edit Review Modal */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Закрити"
            onClick={() => setModalOpen(false)}
            className="absolute inset-0 bg-brand-navy/50 backdrop-blur-xs"
          />
          <div className="relative z-10 max-h-[94svh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between gap-4 border-b border-border-subtle/70 pb-3.5">
              <div>
                <h2 className="text-lg font-semibold text-ink">
                  {editingReviewId ? "Редагувати відгук" : "Додати відгук"}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Заповніть дані відгуку та за бажанням додайте посилання на відгук у Google Картах.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-surface-subtle text-ink-secondary hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="mt-4 space-y-3.5">
              {/* Live Google-style preview card */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-border-subtle/80 bg-surface-subtle/70 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <GoogleAvatar
                    authorName={authorName || "Г"}
                    avatarUrl={avatarUrl}
                    avatarBg={avatarBg}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {authorName.trim() || "Ім'я пацієнта"}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {serviceLabel.trim() || "Пацієнт клініки"}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  {Array.from({ length: rating }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-brand text-brand" />
                  ))}
                </div>
              </div>

              {/* Main 2-column desktop layout (no scroll on desktop, stacked on mobile) */}
              <div className="grid gap-3.5 md:grid-cols-12">
                <div className="space-y-3 md:col-span-5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">Ім&apos;я автора</label>
                    <input
                      type="text"
                      required
                      value={authorName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAuthorName(val);
                        if (Math.abs(val.length - lastColorLenRef.current) >= 3) {
                          lastColorLenRef.current = val.length;
                          setAvatarBg((prev) => pickRandomGoogleAvatarColor(prev));
                        }
                      }}
                      placeholder="Наприклад, Ірина С."
                      className="w-full rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">
                      Послуга <span className="font-normal text-ink-muted">(необов&apos;язково)</span>
                    </label>
                    <input
                      type="text"
                      value={serviceLabel}
                      onChange={(e) => setServiceLabel(e.target.value)}
                      placeholder="Наприклад, УЗД судин"
                      className="w-full rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">Оцінка</label>
                    <div className="inline-flex w-full items-center justify-between rounded-xl border border-border-subtle bg-surface-subtle px-3 py-1.5">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            aria-label={`Оцінка ${star} з 5`}
                            className="cursor-pointer rounded-md p-1 transition-transform hover:scale-110"
                          >
                            <Star
                              className={cn(
                                "h-4.5 w-4.5",
                                star <= rating ? "fill-brand text-brand" : "text-border-subtle"
                              )}
                            />
                          </button>
                        ))}
                      </div>
                      <span className="text-xs font-semibold text-ink-muted">{rating}/5</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col md:col-span-7">
                  <label className="mb-1 block text-xs font-semibold text-ink">Текст відгуку</label>
                  <textarea
                    rows={5}
                    required
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    placeholder="Введіть текст відгуку..."
                    className="min-h-[140px] w-full flex-1 resize-none rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <GoogleMark className="h-3.5 w-3.5" />
                    <span>
                      Посилання на відгук у Google{" "}
                      <span className="font-normal text-ink-muted">(необов&apos;язково)</span>
                    </span>
                  </label>
                  <input
                    type="url"
                    value={googleMapsUrl}
                    onChange={(e) => setGoogleMapsUrl(e.target.value)}
                    placeholder="https://maps.app.goo.gl/..."
                    className="w-full rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2 text-xs text-ink focus:border-brand focus:bg-white focus:outline-none"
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
                    className="w-full rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2 text-xs text-ink focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-border-subtle/70 pt-3.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="cursor-pointer rounded-full border border-border-subtle px-4 py-2 text-xs font-semibold text-ink-secondary hover:bg-surface-subtle"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  disabled={submittingModal}
                  className="cursor-pointer rounded-full bg-brand px-5 py-2 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
                >
                  {submittingModal
                    ? "Зберігаємо..."
                    : editingReviewId
                      ? "Зберегти зміни"
                      : "Опублікувати"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
