"use client";

import { CheckCircle2, AlertTriangle, Plus, RotateCcw, Save, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { PillButton } from "@/components/ui/PillButton";
import { showAdminToast } from "@/lib/admin-toast";
import { CLINIC_DIRECTIONS } from "@/lib/directions";
import {
  DEFAULT_ABOUT_SPACE_SLIDES,
  resolveSiteMedia,
  SITE_MEDIA_DEFAULTS,
  SITE_MEDIA_SLOTS,
  type SiteMediaPageKey,
} from "@/lib/site-media";
import type { SiteMedia } from "@/lib/types";
import { cn } from "@/lib/utils";

const GROUPS = ["Головна", "Про нас", "Послуги", "Лікарі", "Блог", "Контакти"] as const;

export function SiteMediaManager({ initialSiteMedia }: { initialSiteMedia?: SiteMedia }) {
  const router = useRouter();
  const [media, setMedia] = useState<SiteMedia>(() => ({
    ...initialSiteMedia,
    directionImages: { ...(initialSiteMedia?.directionImages ?? {}) },
  }));
  const mediaRef = useRef(media);
  mediaRef.current = media;
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const resolved = resolveSiteMedia(media);

  const persistMedia = async (nextMedia: SiteMedia, successMessage?: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/clinic", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteMedia: nextMedia }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Не вдалося зберегти фотографії.");
      router.refresh();
      const msg = successMessage || "Фотографії збережено та оновлено на сайті";
      showAdminToast(msg);
      setFeedback({
        type: "ok",
        text: msg,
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

  const handleUpload = async (
    slotId: string,
    file: File,
    previousUrl: string | undefined,
    onDone: (newUrl: string) => SiteMedia
  ) => {
    setUploadingKey(slotId);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "site");
      if (previousUrl?.startsWith("/uploads/")) {
        fd.append("previousUrl", previousUrl);
      }

      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || "Не вдалося завантажити фото.");
      }

      const nextMedia = onDone(data.url);
      mediaRef.current = nextMedia;
      setMedia(nextMedia);
      await persistMedia(nextMedia, "Фото завантажено та оновлено на сайті.");
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка завантаження файлу.",
      });
    } finally {
      setUploadingKey(null);
    }
  };

  const updatePageSlot = (key: SiteMediaPageKey, value: string) => {
    setMedia((prev) => ({ ...prev, [key]: value }));
  };

  const updateDirectionSlot = (slug: string, value: string) => {
    setMedia((prev) => ({
      ...prev,
      directionImages: {
        ...(prev.directionImages ?? {}),
        [slug]: value,
      },
    }));
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Фото та медіа сайту</h1>
          <p className="text-sm text-ink-muted">
            Замінюйте будь-які банери, фото розділів та зображення напрямків клініки в один клік.
          </p>
        </div>

        <PillButton
          type="button"
          variant="primary"
          size="md"
          disabled={saving}
          onClick={() => persistMedia(media)}
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? "Збереження..." : "Зберегти всі URL"}
        </PillButton>
      </div>

      {feedback ? (
        <div
          className={cn(
            "flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium",
            feedback.type === "ok"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-danger/10 text-danger"
          )}
          role="alert"
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {/* Page banners & section photos */}
      <div className="space-y-8">
        {GROUPS.map((group) => {
          const slots = SITE_MEDIA_SLOTS.filter((s) => s.group === group);
          return (
            <section key={group} className="space-y-4">
              <h2 className="text-base font-semibold text-ink">Сторінка «{group}»</h2>
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {slots.map((slot) => {
                  const currentUrl = resolved[slot.key];
                  const isCustom = Boolean(media[slot.key]?.trim());
                  const isUploading = uploadingKey === slot.key;

                  return (
                    <div
                      key={slot.key}
                      className="flex flex-col overflow-hidden rounded-2xl border border-[#e4e7ec] bg-white"
                    >
                      <div className="relative aspect-[16/9] bg-surface-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={currentUrl}
                          alt={slot.label}
                          className="h-full w-full object-cover"
                        />
                        {isCustom ? (
                          <span className="absolute right-3 top-3 rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-medium text-white shadow-xs">
                            Змінено
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
                        <div>
                          <p className="text-sm font-semibold text-ink">{slot.label}</p>
                          <p className="mt-0.5 text-xs text-ink-muted">{slot.hint}</p>
                        </div>

                        <div className="space-y-2.5">
                          <input
                            type="text"
                            value={media[slot.key] ?? ""}
                            onChange={(e) => updatePageSlot(slot.key, e.target.value)}
                            placeholder={SITE_MEDIA_DEFAULTS[slot.key]}
                            className="h-9 w-full rounded-xl border border-[#e4e7ec] px-3 text-xs outline-none focus:border-brand"
                          />

                          <div className="flex items-center gap-2">
                            <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#e4e7ec] bg-surface-subtle px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-brand hover:text-brand">
                              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{isUploading ? "Завантаження..." : "Завантажити фото"}</span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                disabled={isUploading}
                                className="sr-only"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = "";
                                  if (!file) return;
                                  void handleUpload(slot.key, file, mediaRef.current[slot.key], (url) => ({
                                    ...mediaRef.current,
                                    [slot.key]: url,
                                  }));
                                }}
                              />
                            </label>

                            {isCustom ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = { ...media, [slot.key]: "" };
                                  setMedia(next);
                                  void persistMedia(next, "Скинуто до стандартного фото.");
                                }}
                                title="Скинути до стандартного"
                                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#e4e7ec] text-ink-muted transition-colors hover:border-danger/40 hover:text-danger"
                              >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* Clinic Directions photos */}
        <section className="space-y-4 border-t border-[#e4e7ec] pt-6">
          <div>
            <h2 className="text-base font-semibold text-ink">Напрямки клініки</h2>
            <p className="text-xs text-ink-muted">
              Фотографії у блоці «Напрямки клініки» на головній сторінці та на сторінках окремих напрямків.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {CLINIC_DIRECTIONS.map((dir) => {
              const slotId = `dir-${dir.slug}`;
              const currentUrl = resolved.directionImages[dir.slug] || dir.image;
              const customVal = media.directionImages?.[dir.slug] ?? "";
              const isCustom = Boolean(customVal.trim());
              const isUploading = uploadingKey === slotId;

              return (
                <div
                  key={dir.slug}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#e4e7ec] bg-white"
                >
                  <div className="relative aspect-[16/9] bg-surface-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={currentUrl}
                      alt={dir.title}
                      className="h-full w-full object-cover"
                    />
                    {isCustom ? (
                      <span className="absolute right-3 top-3 rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-medium text-white shadow-xs">
                        Змінено
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
                    <div>
                      <p className="text-sm font-semibold text-ink">{dir.title}</p>
                      <p className="mt-0.5 text-xs text-ink-muted">Напрямок: {dir.badge}</p>
                    </div>

                    <div className="space-y-2.5">
                      <input
                        type="text"
                        value={customVal}
                        onChange={(e) => updateDirectionSlot(dir.slug, e.target.value)}
                        placeholder={dir.image}
                        className="h-9 w-full rounded-xl border border-[#e4e7ec] px-3 text-xs outline-none focus:border-brand"
                      />

                      <div className="flex items-center gap-2">
                        <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#e4e7ec] bg-surface-subtle px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-brand hover:text-brand">
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isUploading ? "Завантаження..." : "Завантажити фото"}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={isUploading}
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = "";
                              if (!file) return;
                              void handleUpload(slotId, file, customVal, (url) => ({
                                ...mediaRef.current,
                                directionImages: {
                                  ...(mediaRef.current.directionImages ?? {}),
                                  [dir.slug]: url,
                                },
                              }));
                            }}
                          />
                        </label>

                        {isCustom ? (
                          <button
                            type="button"
                            onClick={() => {
                              const nextDirs = { ...(media.directionImages ?? {}) };
                              delete nextDirs[dir.slug];
                              const next = { ...media, directionImages: nextDirs };
                              setMedia(next);
                              void persistMedia(next, "Скинуто до стандартного фото.");
                            }}
                            title="Скинути до стандартного"
                            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#e4e7ec] text-ink-muted transition-colors hover:border-danger/40 hover:text-danger"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* About page space slider photos */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e7ec] pb-2">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Слайдер «Простір та обладнання» (Про нас)
              </h2>
              <p className="text-xs text-ink-muted">
                Фотографії у слайдері на сторінці «Про нас» — можна завантажити власні, замінити або видалити.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{uploadingKey === "about-slide-new" ? "Завантаження..." : "Додати фото"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingKey === "about-slide-new"}
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    const currentSlides =
                      mediaRef.current.aboutSpaceSlides && mediaRef.current.aboutSpaceSlides.length > 0
                        ? mediaRef.current.aboutSpaceSlides
                        : DEFAULT_ABOUT_SPACE_SLIDES;
                    void handleUpload("about-slide-new", file, undefined, (url) => ({
                      ...mediaRef.current,
                      aboutSpaceSlides: [...currentSlides, url],
                    }));
                  }}
                />
              </label>

              {media.aboutSpaceSlides && media.aboutSpaceSlides.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...media };
                    delete next.aboutSpaceSlides;
                    setMedia(next);
                    void persistMedia(next, "Слайдер скинуто до стандартних фото.");
                  }}
                  title="Скинути слайдер до стандартних фото"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#e4e7ec] text-ink-muted transition-colors hover:border-danger/40 hover:text-danger"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {resolved.aboutSpaceSlides.map((slideUrl, idx) => {
              const slotId = `about-slide-${idx}`;
              const isUploading = uploadingKey === slotId;
              const currentSlides =
                media.aboutSpaceSlides && media.aboutSpaceSlides.length > 0
                  ? media.aboutSpaceSlides
                  : DEFAULT_ABOUT_SPACE_SLIDES;

              return (
                <div
                  key={`${slotId}-${slideUrl}`}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#e4e7ec] bg-white"
                >
                  <div className="relative aspect-[4/3] bg-surface-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={slideUrl}
                      alt={`Слайд клініки ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                      Слайд {idx + 1}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 p-3">
                    <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#e4e7ec] bg-surface-subtle px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-brand hover:text-brand">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isUploading ? "Завантаження..." : "Замінити"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={isUploading}
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          const baseSlides =
                            mediaRef.current.aboutSpaceSlides &&
                            mediaRef.current.aboutSpaceSlides.length > 0
                              ? [...mediaRef.current.aboutSpaceSlides]
                              : [...DEFAULT_ABOUT_SPACE_SLIDES];
                          void handleUpload(slotId, file, slideUrl, (url) => {
                            baseSlides[idx] = url;
                            return { ...mediaRef.current, aboutSpaceSlides: baseSlides };
                          });
                        }}
                      />
                    </label>

                    {currentSlides.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          const nextSlides = currentSlides.filter((_, i) => i !== idx);
                          const next = { ...media, aboutSpaceSlides: nextSlides };
                          setMedia(next);
                          void persistMedia(next, "Фото видалено зі слайдера.");
                        }}
                        title="Видалити фото"
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#e4e7ec] text-danger transition-colors hover:bg-danger/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
