"use client";

import { ChevronDown, EyeOff, Image as ImageIcon, Pencil, Plus, Search, Star, Trash2, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { PillButton } from "@/components/ui/PillButton";
import { FaqListEditor } from "@/components/admin/FaqListEditor";
import { showAdminToast } from "@/lib/admin-toast";
import { getServiceDetailUk, localizeServiceUk } from "@/lib/home-uk";
import type { FaqItem, ServiceCategory, ServiceCategorySlug, ServiceItem } from "@/lib/types";
import { cn } from "@/lib/utils";

type ServiceForm = {
  title: string;
  category: ServiceCategorySlug;
  priceLabel: string;
  durationMin: string;
  note: string;
  prepNote: string;
  icon: ServiceItem["icon"];
  featured: boolean;
  active: boolean;
  heroImage: string;
  overviewTitle: string;
  overviewParagraphsText: string;
  whatToExpect: string;
  aftercare: string;
  detailsText: string;
  includedItemsText: string;
  faqs: FaqItem[];
};

const EMPTY_SERVICE: ServiceForm = {
  title: "",
  category: "ultrasound-general",
  priceLabel: "",
  durationMin: "30",
  note: "",
  prepNote: "",
  icon: "stethoscope",
  featured: false,
  active: true,
  heroImage: "",
  overviewTitle: "",
  overviewParagraphsText: "",
  whatToExpect: "",
  aftercare: "",
  detailsText: "",
  includedItemsText: "",
  faqs: [],
};

function splitLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

const ICON_OPTIONS: Array<{ value: ServiceItem["icon"]; label: string }> = [
  { value: "none", label: "Без іконки" },
  { value: "stethoscope", label: "Консультація" },
  { value: "heart-pulse", label: "Кардіологія" },
  { value: "waves", label: "УЗД" },
  { value: "activity", label: "Діагностика" },
  { value: "scan", label: "Сканування" },
  { value: "shield-check", label: "Профілактика" },
  { value: "clock", label: "Моніторинг" },
  { value: "bone", label: "Ортопедія" },
  { value: "wind", label: "Дихання" },
  { value: "clipboard-check", label: "Огляд" },
];

export function ServicesManager({
  initialCategories,
  initialServices,
}: {
  initialCategories: ServiceCategory[];
  initialServices: ServiceItem[];
}) {
  const router = useRouter();
  const [services, setServices] = useState<ServiceItem[]>(initialServices);
  const [categoryFilter, setCategoryFilter] = useState<ServiceCategorySlug | "all">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "hidden" | "featured">("all");
  const [query, setQuery] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ServiceForm>(EMPTY_SERVICE);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const categoryMap = useMemo(
    () => new Map(initialCategories.map((c) => [c.slug, c.shortTitle || c.title])),
    [initialCategories]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((s) => {
      if (categoryFilter !== "all" && s.category !== categoryFilter) return false;
      if (statusFilter === "active" && s.active === false) return false;
      if (statusFilter === "hidden" && s.active !== false) return false;
      if (statusFilter === "featured" && !s.featured) return false;
      if (q) {
        const hay = `${s.title} ${s.note} ${s.priceLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, statusFilter, query, services]);

  const counts = useMemo(
    () => ({
      all: services.length,
      active: services.filter((s) => s.active !== false).length,
      hidden: services.filter((s) => s.active === false).length,
      featured: services.filter((s) => s.featured).length,
    }),
    [services]
  );

  const refresh = async () => {
    const res = await fetch("/api/admin/services");
    if (!res.ok) return;
    const data = (await res.json()) as { services: ServiceItem[] };
    setServices(data.services);
    router.refresh();
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_SERVICE);
    setAdvancedOpen(false);
    setEditorOpen(true);
    setFeedback(null);
  };

  const openEdit = (service: ServiceItem) => {
    const dc = service.detailContent;
    setEditingId(service.id);
    setForm({
      title: service.title,
      category: service.category,
      priceLabel: service.priceLabel,
      durationMin: service.durationMin ? String(service.durationMin) : "",
      note: service.note,
      prepNote: service.prepNote ?? "",
      icon: service.icon,
      featured: Boolean(service.featured),
      active: service.active !== false,
      heroImage: dc?.heroImage ?? "",
      overviewTitle: dc?.overviewTitle ?? "",
      overviewParagraphsText: dc?.overviewParagraphs?.join("\n") ?? "",
      whatToExpect: dc?.whatToExpect ?? "",
      aftercare: dc?.aftercare ?? "",
      detailsText: dc?.details?.join("\n") ?? "",
      includedItemsText: dc?.includedItems?.join("\n") ?? "",
      faqs: dc?.faqs?.length
        ? dc.faqs
        : getServiceDetailUk(localizeServiceUk(service)).faqs,
    });
    setAdvancedOpen(false);
    setEditorOpen(true);
    setFeedback(null);
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const detailContent = {
        heroImage: form.heroImage.trim() || undefined,
        overviewTitle: form.overviewTitle.trim() || undefined,
        overviewParagraphs: splitLines(form.overviewParagraphsText),
        whatToExpect: form.whatToExpect.trim() || undefined,
        aftercare: form.aftercare.trim() || undefined,
        details: splitLines(form.detailsText),
        includedItems: splitLines(form.includedItemsText),
        faqs: form.faqs
          .map((item) => ({
            question: item.question.trim(),
            answer: item.answer.trim(),
          }))
          .filter((item) => item.question.length > 0 && item.answer.length > 0),
      };

      const payload = {
        title: form.title.trim(),
        category: form.category,
        priceLabel: form.priceLabel.trim(),
        durationMin: form.durationMin.trim() ? Number(form.durationMin) : undefined,
        note: form.note.trim(),
        prepNote: form.prepNote.trim(),
        icon: form.icon,
        featured: form.featured,
        active: form.active,
        detailContent,
      };
      const url = editingId ? `/api/admin/services/${editingId}` : "/api/admin/services";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Не вдалося зберегти послугу.");
      await refresh();
      setEditorOpen(false);
      const okMsg = editingId ? "Послугу та ціну оновлено" : "Нову послугу додано";
      showAdminToast(okMsg);
      setFeedback({
        type: "ok",
        text: okMsg,
      });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка збереження.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (service: ServiceItem) => {
    if (!window.confirm(`Видалити послугу «${service.title}»?`)) return;
    const res = await fetch(`/api/admin/services/${service.id}`, { method: "DELETE" });
    if (!res.ok) {
      setFeedback({ type: "err", text: "Не вдалося видалити послугу." });
      return;
    }
    await refresh();
    setFeedback({ type: "ok", text: `Видалено послугу «${service.title}».` });
  };

  const handleToggleFeatured = async (service: ServiceItem) => {
    const nextFeatured = !service.featured;
    setServices((prev) =>
      prev.map((s) => (s.id === service.id ? { ...s, featured: nextFeatured } : s))
    );
    const res = await fetch(`/api/admin/services/${service.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ featured: nextFeatured }),
    });
    if (!res.ok) {
      await refresh();
      return;
    }
    showAdminToast(nextFeatured ? "Додано у вибрані послуги" : "Прибрано з вибраних");
  };

  const handleToggleActive = async (service: ServiceItem) => {
    const nextActive = service.active === false;
    setServices((prev) =>
      prev.map((s) => (s.id === service.id ? { ...s, active: nextActive } : s))
    );
    const res = await fetch(`/api/admin/services/${service.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: nextActive }),
    });
    if (!res.ok) {
      await refresh();
      return;
    }
    showAdminToast(nextActive ? "Послуга активна на сайті" : "Послугу приховано");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Послуги та ціни</h1>
          <p className="text-sm text-ink-muted">
            Керування прайсом клініки. Зміни одразу оновлюються на сторінці послуг та у формі запису.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-brand px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-brand-hover"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Додати послугу</span>
        </button>
      </div>

      {/* Status tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: "Усі", count: counts.all },
            { key: "active", label: "Активні", count: counts.active },
            { key: "featured", label: "Обрані на головній", count: counts.featured },
            { key: "hidden", label: "Приховані", count: counts.hidden },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                active
                  ? "border-brand bg-brand text-white"
                  : "border-[#e4e7ec] bg-white text-ink-secondary hover:bg-surface-muted hover:text-ink"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                  active ? "bg-white/20 text-white" : "bg-surface-muted text-ink-muted"
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-[#e4e7ec] bg-white p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-7">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Пошук послуги або ціни..."
            className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-brand"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as ServiceCategorySlug | "all")}
          className="h-10 rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-brand sm:col-span-5"
        >
          <option value="all">Усі категорії ({services.length})</option>
          {initialCategories.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.shortTitle || cat.title}
            </option>
          ))}
        </select>
      </div>

      {feedback ? (
        <div
          className={cn(
            "rounded-2xl px-4 py-3 text-sm font-medium",
            feedback.type === "ok"
              ? "border border-success/30 bg-success/10 text-ink"
              : "border border-danger/30 bg-danger/10 text-danger"
          )}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-[#e4e7ec] bg-white">
        {filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-ink-muted">Послуг не знайдено.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#e4e7ec] bg-[#f9fafb] text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  <th className="px-4 py-3">Послуга</th>
                  <th className="px-4 py-3">Категорія</th>
                  <th className="px-4 py-3">Ціна</th>
                  <th className="px-4 py-3">Тривалість</th>
                  <th className="px-4 py-3 text-right">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e4e7ec]">
                {filtered.map((srv) => {
                  const thumb = srv.detailContent?.heroImage;
                  return (
                    <tr
                      key={srv.id}
                      className={cn(
                        "transition-colors hover:bg-[#f9fafb]/80",
                        srv.active === false && "opacity-60"
                      )}
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          {thumb ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={thumb}
                              alt={srv.title}
                              className="h-10 w-14 shrink-0 rounded-lg border border-[#e4e7ec] object-cover"
                            />
                          ) : (
                            <span className="inline-flex h-10 w-14 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#d8dee8] bg-[#f8fafc] text-ink-muted">
                              <ImageIcon className="h-4 w-4" aria-hidden="true" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-semibold text-ink">{srv.title}</p>
                              {srv.featured ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
                                  <Star className="h-3 w-3 fill-amber-500 text-amber-500" aria-label="Обрана" />
                                  Вибрана
                                </span>
                              ) : null}
                              {srv.active === false ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                  <EyeOff className="h-2.5 w-2.5" />
                                  Прихована
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">{srv.note}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-body">
                        <span className="inline-block rounded-full bg-[#f4f5f7] px-2.5 py-1 font-medium text-ink-secondary">
                          {categoryMap.get(srv.category) ?? srv.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-semibold whitespace-nowrap text-brand">
                        {srv.priceLabel}
                      </td>
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap text-ink-muted">
                        {srv.durationMin ? `${srv.durationMin} хв` : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleFeatured(srv)}
                            title={
                              srv.featured
                                ? "Прибрати з вибраних послуг"
                                : "Показувати у вибраних послугах"
                            }
                            aria-label={`Вибрана послуга ${srv.title}`}
                            className={cn(
                              "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors",
                              srv.featured
                                ? "border-amber-300 bg-amber-50 text-amber-600"
                                : "border-[#e4e7ec] text-ink-secondary hover:bg-surface-muted"
                            )}
                          >
                            <Star
                              className={cn(
                                "h-3.5 w-3.5",
                                srv.featured && "fill-amber-500 text-amber-500"
                              )}
                            />
                          </button>

                          <button
                            type="button"
                            role="switch"
                            aria-checked={srv.active !== false}
                            aria-label={`Активність послуги ${srv.title}`}
                            title={srv.active !== false ? "Активна на сайті" : "Прихована на сайті"}
                            onClick={() => handleToggleActive(srv)}
                            className={cn(
                              "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors",
                              srv.active !== false ? "bg-brand" : "bg-slate-200"
                            )}
                          >
                            <span
                              className={cn(
                                "inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform",
                                srv.active !== false ? "translate-x-4.5" : "translate-x-1"
                              )}
                            />
                          </button>

                          <button
                            type="button"
                            onClick={() => openEdit(srv)}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-muted hover:text-ink"
                            aria-label={`Редагувати ${srv.title}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(srv)}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-danger hover:bg-danger/10"
                            aria-label={`Видалити ${srv.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editorOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/45 p-4 backdrop-blur-[2px]">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-ink">
                {editingId ? "Редагувати послугу" : "Нова послуга"}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-lg p-1 text-ink-muted hover:bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Назва послуги</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm outline-none focus:border-brand"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Категорія</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as ServiceCategorySlug })
                    }
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-brand"
                  >
                    {initialCategories.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.shortTitle || cat.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Ціна</label>
                  <input
                    type="text"
                    required
                    value={form.priceLabel}
                    onChange={(e) => setForm({ ...form, priceLabel: e.target.value })}
                    placeholder="від 650 грн"
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    Тривалість (хв)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={form.durationMin}
                    onChange={(e) => setForm({ ...form, durationMin: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Іконка</label>
                  <select
                    value={form.icon}
                    onChange={(e) =>
                      setForm({ ...form, icon: e.target.value as ServiceItem["icon"] })
                    }
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-brand"
                  >
                    {ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Короткий опис</label>
                <textarea
                  rows={3}
                  required
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  className="w-full rounded-xl border border-[#e4e7ec] p-3 text-sm outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Підготовка до обстеження <span className="font-normal text-ink-muted">(необов&apos;язково)</span>
                </label>
                <textarea
                  rows={2}
                  value={form.prepNote}
                  onChange={(e) => setForm({ ...form, prepNote: e.target.value })}
                  placeholder="Напр.: приходити натщесерце або за 15 хв до прийому"
                  className="w-full rounded-xl border border-[#e4e7ec] p-3 text-sm outline-none focus:border-brand"
                />
              </div>

              {/* Photo upload & preview */}
              <div className="rounded-2xl border border-[#e4e7ec] bg-[#fafbfc] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-ink">Фото послуги</p>
                    <p className="text-[11px] text-ink-muted">
                      Показується на сторінці послуги та в таблиці адмінки.
                    </p>
                  </div>
                  {form.heroImage ? (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, heroImage: "" })}
                      className="cursor-pointer text-xs font-medium text-danger hover:underline"
                    >
                      Видалити фото
                    </button>
                  ) : null}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  {form.heroImage ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={form.heroImage}
                      alt={form.title || "Фото послуги"}
                      className="h-20 w-28 shrink-0 rounded-xl border border-[#e4e7ec] object-cover"
                    />
                  ) : (
                    <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-xl border border-dashed border-[#d8dee8] bg-white text-ink-muted">
                      <ImageIcon className="h-5 w-5" aria-hidden="true" />
                    </div>
                  )}

                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="text"
                      value={form.heroImage}
                      onChange={(e) => setForm({ ...form, heroImage: e.target.value })}
                      placeholder="/images/vascular-doppler.jpg або завантажте файл"
                      className="h-10 min-w-0 flex-1 rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-brand"
                    />
                    <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#e4e7ec] bg-white px-3.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{uploadingPhoto ? "Завантаження..." : "Завантажити"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={uploadingPhoto}
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          setUploadingPhoto(true);
                          try {
                            const fd = new FormData();
                            fd.append("file", file);
                            fd.append("bucket", "services");
                            const res = await fetch("/api/admin/media", {
                              method: "POST",
                              body: fd,
                            });
                            const data = (await res.json().catch(() => null)) as {
                              url?: string;
                              error?: string;
                            } | null;
                            if (res.ok && data?.url) {
                              setForm((prev) => ({ ...prev, heroImage: data.url! }));
                            } else {
                              setFeedback({
                                type: "err",
                                text: data?.error || "Не вдалося завантажити фото послуги.",
                              });
                            }
                          } finally {
                            setUploadingPhoto(false);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Collapsible advanced page details */}
              <div className="rounded-2xl border border-[#e4e7ec] bg-[#fafbfc]">
                <button
                  type="button"
                  onClick={() => setAdvancedOpen((prev) => !prev)}
                  className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left"
                >
                  <div>
                    <p className="text-xs font-semibold text-ink">
                      Розширений опис сторінки послуги (необов&apos;язково)
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      Детальні абзаци, переваги, що включено та часті питання
                    </p>
                  </div>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 text-ink-muted transition-transform",
                      advancedOpen && "rotate-180"
                    )}
                  />
                </button>

                {advancedOpen ? (
                  <div className="space-y-3 border-t border-[#e4e7ec] p-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink">
                        Заголовок огляду
                      </label>
                      <input
                        type="text"
                        value={form.overviewTitle}
                        onChange={(e) => setForm({ ...form, overviewTitle: e.target.value })}
                        placeholder="Чому обирають УЗД судин у ВенОм?"
                        className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-brand"
                      />
                    </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    Абзаци огляду (кожен абзац з нового рядка)
                  </label>
                  <textarea
                    rows={3}
                    value={form.overviewParagraphsText}
                    onChange={(e) => setForm({ ...form, overviewParagraphsText: e.target.value })}
                    className="w-full rounded-xl border border-[#e4e7ec] bg-white p-3 text-sm outline-none focus:border-brand"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">
                      Як проходить обстеження
                    </label>
                    <textarea
                      rows={2}
                      value={form.whatToExpect}
                      onChange={(e) => setForm({ ...form, whatToExpect: e.target.value })}
                      className="w-full rounded-xl border border-[#e4e7ec] bg-white p-2.5 text-sm outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">
                      Підготовка та рекомендації
                    </label>
                    <textarea
                      rows={2}
                      value={form.aftercare}
                      onChange={(e) => setForm({ ...form, aftercare: e.target.value })}
                      className="w-full rounded-xl border border-[#e4e7ec] bg-white p-2.5 text-sm outline-none focus:border-brand"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">
                      Ключові переваги (по 1 в рядку)
                    </label>
                    <textarea
                      rows={3}
                      value={form.detailsText}
                      onChange={(e) => setForm({ ...form, detailsText: e.target.value })}
                      className="w-full rounded-xl border border-[#e4e7ec] bg-white p-2.5 text-sm outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink">
                      Що включено (по 1 в рядку)
                    </label>
                    <textarea
                      rows={3}
                      value={form.includedItemsText}
                      onChange={(e) => setForm({ ...form, includedItemsText: e.target.value })}
                      className="w-full rounded-xl border border-[#e4e7ec] bg-white p-2.5 text-sm outline-none focus:border-brand"
                    />
                  </div>
                </div>

                </div>
                ) : null}
              </div>

              {/* FAQ для цієї послуги */}
              <div className="rounded-2xl border border-[#e4e7ec] bg-white p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-ink-muted">
                    Якщо список порожній — на сторінці послуги показуються стандартні питання.
                  </span>
                  {editingId && form.faqs.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        const current = services.find((s) => s.id === editingId);
                        if (!current) return;
                        const fallbackFaqs = getServiceDetailUk(localizeServiceUk(current)).faqs;
                        if (fallbackFaqs.length > 0) {
                          setForm((prev) => ({ ...prev, faqs: fallbackFaqs }));
                        }
                      }}
                      className="cursor-pointer rounded-full border border-[#e4e7ec] bg-[#f8fafc] px-3 py-1 text-[11px] font-medium text-ink transition-colors hover:border-brand hover:text-brand"
                    >
                      Завантажити стандартні FAQ
                    </button>
                  ) : null}
                </div>
                <FaqListEditor
                  items={form.faqs}
                  onChange={(faqs) => setForm({ ...form, faqs })}
                  title="Часті запитання (FAQ) цієї послуги"
                  addLabel="Додати питання"
                  emptyText="Власних питань для цієї послуги ще немає (використовуються стандартні)."
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <PillButton
                  variant="outline"
                  size="md"
                  dot={false}
                  onClick={() => setEditorOpen(false)}
                >
                  Скасувати
                </PillButton>
                <PillButton type="submit" variant="primary" size="md" dot={false} disabled={saving}>
                  {saving ? "Збереження..." : "Зберегти послугу"}
                </PillButton>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
