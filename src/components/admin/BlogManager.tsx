"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  Download,
  EyeOff,
  Mail,
  Pencil,
  Plus,
  Send,
  Star,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  BLOG_CATEGORY_VALUES,
  formatBlogDateUk,
  type BlogCategory,
  type BlogPost,
  type BlogSection,
} from "@/lib/blog-data";
import type { NewsletterSubscriber } from "@/lib/types";
import { cn, formatShortDate } from "@/lib/utils";

type EditorState = {
  id: string | null;
  title: string;
  category: BlogCategory;
  tagsText: string;
  excerpt: string;
  authorName: string;
  authorRole: string;
  coverImageUrl: string;
  coverImageAlt: string;
  published: boolean;
  featured: boolean;
  sections: BlogSection[];
};

const EMPTY_EDITOR: EditorState = {
  id: null,
  title: "",
  category: "Здоров'я судин",
  tagsText: "",
  excerpt: "",
  authorName: "Команда VenOM",
  authorRole: "Медичний центр · Дрогобич",
  coverImageUrl: "/images/clinic-interior.jpg",
  coverImageAlt: "",
  published: true,
  featured: false,
  sections: [{ heading: "", body: "" }],
};

function postToEditor(post: BlogPost): EditorState {
  return {
    id: post.id,
    title: post.title,
    category: post.category,
    tagsText: post.tags.join(", "),
    excerpt: post.excerpt,
    authorName: post.authorName,
    authorRole: post.authorRole,
    coverImageUrl: post.coverImageUrl,
    coverImageAlt: post.coverImageAlt,
    published: post.published,
    featured: Boolean(post.featured),
    sections: post.sections.length > 0 ? post.sections.map((s) => ({ ...s })) : [{ heading: "", body: "" }],
  };
}

export function BlogManager({
  initialPosts,
  initialSubscribers,
}: {
  initialPosts: BlogPost[];
  initialSubscribers: NewsletterSubscriber[];
}) {
  const [activeTab, setActiveTab] = useState<"posts" | "subscribers">("posts");
  const [posts, setPosts] = useState<BlogPost[]>(initialPosts);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>(initialSubscribers);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingCoverId, setUploadingCoverId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [broadcastSubject, setBroadcastSubject] = useState("");
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const [deletingSubscriberId, setDeletingSubscriberId] = useState<string | null>(null);
  const [notifySubscribersOnPublish, setNotifySubscribersOnPublish] = useState(true);

  const openCreate = () => {
    setFeedback(null);
    setEditor({ ...EMPTY_EDITOR, sections: [{ heading: "", body: "" }] });
  };

  const openEdit = (post: BlogPost) => {
    setFeedback(null);
    setEditor(postToEditor(post));
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor) return;

    setSaving(true);
    setFeedback(null);

    const payload = {
      title: editor.title.trim(),
      category: editor.category,
      tags: editor.tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      excerpt: editor.excerpt.trim(),
      authorName: editor.authorName.trim(),
      authorRole: editor.authorRole.trim(),
      coverImageUrl: editor.coverImageUrl.trim() || "/images/clinic-interior.jpg",
      coverImageAlt: editor.coverImageAlt.trim() || editor.title.trim(),
      published: editor.published,
      featured: editor.featured,
      sections: editor.sections
        .map((s) => ({ heading: s.heading.trim(), body: s.body.trim() }))
        .filter((s) => s.heading || s.body),
      ...(!editor.id && editor.published ? { notifySubscribers: notifySubscribersOnPublish } : {}),
    };

    try {
      const isEdit = Boolean(editor.id);
      const response = await fetch(
        isEdit ? `/api/admin/blog/${editor.id}` : "/api/admin/blog",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = (await response.json().catch(() => null)) as
        | { post?: BlogPost; notifiedCount?: number; error?: string }
        | null;

      if (!response.ok || !data?.post) {
        throw new Error(data?.error || "Не вдалося зберегти статтю.");
      }

      const savedPost = data.post;
      setPosts((prev) => {
        const mapped = isEdit
          ? prev.map((item) => (item.id === savedPost.id ? savedPost : item))
          : [savedPost, ...prev];
        return savedPost.featured
          ? mapped.map((item) => ({ ...item, featured: item.id === savedPost.id }))
          : mapped;
      });
      setEditor(null);
      setFeedback({
        type: "ok",
        text: isEdit
          ? "Статтю оновлено."
          : data.notifiedCount
            ? `Статтю створено та надіслано сповіщення ${data.notifiedCount} підписникам.`
            : "Статтю створено.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Помилка збереження.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFeatured = async (post: BlogPost) => {
    setFeedback(null);
    const response = await fetch(`/api/admin/blog/${post.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ featured: !post.featured }),
    });
    const data = (await response.json().catch(() => null)) as { post?: BlogPost; error?: string } | null;
    if (!response.ok || !data?.post) {
      setFeedback({ type: "error", text: data?.error || "Не вдалося оновити статус." });
      return;
    }
    const updated = data.post;
    setPosts((prev) =>
      prev.map((item) =>
        updated.featured
          ? { ...item, featured: item.id === updated.id }
          : item.id === updated.id
            ? updated
            : item
      )
    );
  };

  const handleTogglePublished = async (post: BlogPost) => {
    setFeedback(null);
    const response = await fetch(`/api/admin/blog/${post.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !post.published }),
    });
    const data = (await response.json().catch(() => null)) as { post?: BlogPost; error?: string } | null;
    if (!response.ok || !data?.post) {
      setFeedback({ type: "error", text: data?.error || "Не вдалося оновити статус." });
      return;
    }
    setPosts((prev) => prev.map((item) => (item.id === post.id ? data.post! : item)));
  };

  const handleUploadCover = async (postId: string, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingCoverId(postId);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch(`/api/admin/blog/${postId}/cover`, {
        method: "POST",
        body: formData,
      });
      const data = (await response.json().catch(() => null)) as { post?: BlogPost; error?: string } | null;
      if (!response.ok || !data?.post) {
        throw new Error(data?.error || "Не вдалося завантажити фото.");
      }
      setPosts((prev) => prev.map((item) => (item.id === postId ? data.post! : item)));
      setEditor((prev) =>
        prev && prev.id === postId ? { ...prev, coverImageUrl: data.post!.coverImageUrl } : prev
      );
      setFeedback({ type: "ok", text: "Обкладинку оновлено." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Помилка завантаження.",
      });
    } finally {
      setUploadingCoverId(null);
    }
  };

  const handleDelete = async (post: BlogPost) => {
    if (!window.confirm(`Видалити статтю «${post.title}»?`)) return;
    setFeedback(null);
    const response = await fetch(`/api/admin/blog/${post.id}`, { method: "DELETE" });
    if (!response.ok) {
      setFeedback({ type: "error", text: "Не вдалося видалити статтю." });
      return;
    }
    setPosts((prev) => prev.filter((item) => item.id !== post.id));
    setFeedback({ type: "ok", text: "Статтю видалено." });
  };

  const handleDeleteSubscriber = async (subscriber: NewsletterSubscriber) => {
    if (!window.confirm(`Видалити підписника ${subscriber.email}?`)) return;
    setDeletingSubscriberId(subscriber.id);
    setFeedback(null);
    try {
      const response = await fetch(`/api/admin/newsletter/${subscriber.id}`, { method: "DELETE" });
      if (!response.ok) {
        setFeedback({ type: "error", text: "Не вдалося видалити підписника." });
        return;
      }
      setSubscribers((prev) => prev.filter((item) => item.id !== subscriber.id));
      setFeedback({ type: "ok", text: `Підписника ${subscriber.email} видалено.` });
    } finally {
      setDeletingSubscriberId(null);
    }
  };

  const handleExportCsv = () => {
    const header = "email,subscribed_at\n";
    const rows = subscribers
      .map((s) => `"${s.email.replace(/"/g, '""')}","${s.subscribedAt}"`)
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `venom-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSendBroadcast = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    setSendingBroadcast(true);
    try {
      const response = await fetch("/api/admin/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: broadcastSubject.trim(),
          message: broadcastMessage.trim(),
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { sentCount?: number; failedCount?: number; error?: string }
        | null;
      if (!response.ok) {
        setFeedback({ type: "error", text: data?.error || "Не вдалося надіслати розсилку." });
        return;
      }
      setFeedback({
        type: "ok",
        text: `Розсилку надіслано: ${data?.sentCount ?? 0} успішно${
          data?.failedCount ? `, помилок: ${data.failedCount}` : ""
        }.`,
      });
      setBroadcastSubject("");
      setBroadcastMessage("");
    } finally {
      setSendingBroadcast(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Блог та оновлення</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Опубліковано: {posts.filter((p) => p.published).length} із {posts.length} · Підписників
            на новини: {subscribers.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-[#e4e7ec] bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab("posts")}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                activeTab === "posts"
                  ? "bg-ink text-white"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              Статті ({posts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("subscribers")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                activeTab === "subscribers"
                  ? "bg-ink text-white"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Підписники ({subscribers.length})</span>
            </button>
          </div>

          {activeTab === "posts" ? (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-brand-hover"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Нова стаття
            </button>
          ) : null}
        </div>
      </div>

      {feedback ? (
        <div
          className={cn(
            "rounded-xl px-4 py-3 text-sm font-medium",
            feedback.type === "ok"
              ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border border-rose-200 bg-rose-50 text-rose-700"
          )}
          role="status"
        >
          {feedback.text}
        </div>
      ) : null}

      {activeTab === "posts" ? (
        /* Posts list */
        <div className="grid gap-4">
          {posts.map((post) => (
          <div
            key={post.id}
            className={cn(
              "flex flex-col gap-4 rounded-2xl border border-[#e4e7ec] bg-white p-4 transition-all sm:flex-row sm:items-center sm:justify-between",
              !post.published && "bg-[#f8fafc] opacity-60"
            )}
          >
            <div className="flex min-w-0 items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.coverImageUrl}
                alt={post.coverImageAlt || post.title}
                className="h-16 w-24 shrink-0 rounded-xl bg-surface-muted object-cover"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-[#e6efff] px-2.5 py-0.5 font-medium text-brand">
                    {post.category}
                  </span>
                  {post.featured ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700">
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                      Рекомендовано
                    </span>
                  ) : null}
                  {!post.published ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                      <EyeOff className="h-3 w-3" />
                      Прихована
                    </span>
                  ) : null}
                  <span className="text-ink-muted">{formatBlogDateUk(post.publishedAt)}</span>
                </div>
                <h2 className="mt-1 truncate text-base font-semibold text-ink">{post.title}</h2>
                <p className="truncate text-xs text-ink-muted">
                  {post.authorName} · {post.readTime}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
              <button
                type="button"
                onClick={() => handleToggleFeatured(post)}
                className={cn(
                  "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors",
                  post.featured
                    ? "border-amber-300 bg-amber-50 text-amber-600"
                    : "border-[#e4e7ec] text-ink-secondary hover:bg-surface-muted"
                )}
                title={
                  post.featured
                    ? "Прибрати з рекомендованих статей"
                    : "Зробити рекомендованою статтею"
                }
                aria-label={`Рекомендована стаття ${post.title}`}
              >
                <Star
                  className={cn(
                    "h-3.5 w-3.5",
                    post.featured && "fill-amber-500 text-amber-500"
                  )}
                />
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={post.published}
                aria-label={`Публікація статті ${post.title}`}
                title={post.published ? "Опублікована на сайті" : "Прихована на сайті"}
                onClick={() => handleTogglePublished(post)}
                className={cn(
                  "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors",
                  post.published ? "bg-brand" : "bg-slate-200"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform",
                    post.published ? "translate-x-4.5" : "translate-x-1"
                  )}
                />
              </button>

              <button
                type="button"
                onClick={() => openEdit(post)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-muted hover:text-ink"
                aria-label={`Редагувати ${post.title}`}
                title="Редагувати"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleDelete(post)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-danger hover:bg-danger/10"
                aria-label={`Видалити ${post.title}`}
                title="Видалити"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Broadcast form */}
          <form
            onSubmit={handleSendBroadcast}
            className="space-y-4 rounded-2xl border border-[#e4e7ec] bg-white p-5 lg:col-span-5"
          >
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-ink">Email-розсилка</h2>
                <p className="text-xs text-ink-muted">
                  Надіслати новину всім підписникам ({subscribers.length})
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink">Тема листа</label>
              <input
                type="text"
                required
                value={broadcastSubject}
                onChange={(e) => setBroadcastSubject(e.target.value)}
                placeholder="Наприклад: Нова стаття про профілактику варикозу"
                className="w-full rounded-xl border border-[#d0d5dd] px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink">Текст повідомлення</label>
              <textarea
                rows={5}
                required
                value={broadcastMessage}
                onChange={(e) => setBroadcastMessage(e.target.value)}
                placeholder="Вітаємо! У нашому блозі вийшла нова стаття..."
                className="w-full resize-none rounded-xl border border-[#d0d5dd] px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={sendingBroadcast || subscribers.length === 0}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{sendingBroadcast ? "Надсилаємо..." : "Надіслати розсилку"}</span>
            </button>
          </form>

          {/* Subscribers list */}
          <div className="rounded-2xl border border-[#e4e7ec] bg-white p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e7ec] pb-3.5">
              <div>
                <h2 className="text-base font-semibold text-ink">Список підписників</h2>
                <p className="text-xs text-ink-muted">
                  Електронні адреси, залишені у підвалі сайту
                </p>
              </div>
              {subscribers.length > 0 ? (
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d0d5dd] px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-subtle"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Експорт CSV</span>
                </button>
              ) : null}
            </div>

            {subscribers.length === 0 ? (
              <div className="py-10 text-center text-sm text-ink-muted">
                Поки що немає жодного підписника.
              </div>
            ) : (
              <div className="mt-3 divide-y divide-[#e4e7ec]">
                {subscribers.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{sub.email}</p>
                      <p className="text-xs text-ink-muted">
                        Підписано: {formatShortDate(sub.subscribedAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={deletingSubscriberId === sub.id}
                      onClick={() => handleDeleteSubscriber(sub)}
                      aria-label={`Видалити ${sub.email}`}
                      className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-danger hover:bg-danger/10 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit modal */}
      {editor ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-brand-navy/45 backdrop-blur-[2px]"
            aria-label="Закрити редактор"
            onClick={() => setEditor(null)}
          />
          <form
            onSubmit={handleSave}
            className="relative z-10 max-h-[90svh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#e4e7ec] pb-4">
              <h2 className="text-xl font-semibold text-ink">
                {editor.id ? "Редагувати статтю" : "Нова стаття блогу"}
              </h2>
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-surface-muted text-ink-secondary hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Заголовок</label>
                <input
                  type="text"
                  required
                  value={editor.title}
                  onChange={(e) => setEditor({ ...editor, title: e.target.value })}
                  className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Категорія</label>
                  <select
                    value={editor.category}
                    onChange={(e) =>
                      setEditor({ ...editor, category: e.target.value as BlogCategory })
                    }
                    className="w-full rounded-xl border border-[#e4e7ec] bg-white px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                  >
                    {BLOG_CATEGORY_VALUES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    Теги (через кому)
                  </label>
                  <input
                    type="text"
                    value={editor.tagsText}
                    onChange={(e) => setEditor({ ...editor, tagsText: e.target.value })}
                    placeholder="узд, судини, поради"
                    className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Короткий опис</label>
                <textarea
                  rows={2}
                  required
                  value={editor.excerpt}
                  onChange={(e) => setEditor({ ...editor, excerpt: e.target.value })}
                  className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Автор</label>
                  <input
                    type="text"
                    required
                    value={editor.authorName}
                    onChange={(e) => setEditor({ ...editor, authorName: e.target.value })}
                    className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Спеціалізація</label>
                  <input
                    type="text"
                    required
                    value={editor.authorRole}
                    onChange={(e) => setEditor({ ...editor, authorRole: e.target.value })}
                    className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Обкладинка статті</label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={editor.coverImageUrl}
                    onChange={(e) => setEditor({ ...editor, coverImageUrl: e.target.value })}
                    placeholder="/images/..."
                    className="min-w-0 flex-1 rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                  />
                  {editor.id ? (
                    <label
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e4e7ec] bg-[#f8fafc] px-3.5 py-2.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted",
                        uploadingCoverId === editor.id && "opacity-60"
                      )}
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      {uploadingCoverId === editor.id ? "Завантаження..." : "Завантажити фото"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(event) => handleUploadCover(editor.id!, event)}
                      />
                    </label>
                  ) : null}
                </div>
              </div>

              <div className="space-y-3 border-t border-[#e4e7ec] pt-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    Розділи статті
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setEditor({
                        ...editor,
                        sections: [...editor.sections, { heading: "", body: "" }],
                      })
                    }
                    className="cursor-pointer text-xs font-semibold text-brand hover:underline"
                  >
                    + Додати розділ
                  </button>
                </div>

                {editor.sections.map((section, idx) => (
                  <div key={idx} className="space-y-2 rounded-2xl bg-[#f6f7f9] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Підзаголовок розділу"
                        value={section.heading}
                        onChange={(e) => {
                          const next = [...editor.sections];
                          next[idx] = { ...next[idx], heading: e.target.value };
                          setEditor({ ...editor, sections: next });
                        }}
                        className="w-full rounded-lg border border-[#e4e7ec] bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none"
                      />
                      {editor.sections.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => {
                            const next = editor.sections.filter((_, i) => i !== idx);
                            setEditor({ ...editor, sections: next });
                          }}
                          className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:text-danger"
                          aria-label="Видалити розділ"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                    <textarea
                      rows={3}
                      required
                      placeholder="Текст розділу"
                      value={section.body}
                      onChange={(e) => {
                        const next = [...editor.sections];
                        next[idx] = { ...next[idx], body: e.target.value };
                        setEditor({ ...editor, sections: next });
                      }}
                      className="w-full rounded-lg border border-[#e4e7ec] bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {!editor.id && editor.published && subscribers.length > 0 ? (
              <label className="mt-4 flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#e4e7ec] bg-[#f8fafc] px-3.5 py-2.5 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={notifySubscribersOnPublish}
                  onChange={(e) => setNotifySubscribersOnPublish(e.target.checked)}
                  className="h-4 w-4 rounded border-[#d0d5dd] text-brand focus:ring-brand"
                />
                <span>
                  Надіслати email-сповіщення про нову статтю всім підписникам ({subscribers.length})
                </span>
              </label>
            ) : null}

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#e4e7ec] pt-4">
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="cursor-pointer rounded-xl border border-[#e4e7ec] px-4 py-2 text-sm font-medium text-ink-secondary hover:bg-surface-muted"
              >
                Скасувати
              </button>
              <button
                type="submit"
                disabled={saving}
                className="cursor-pointer rounded-xl bg-brand px-5 py-2 text-sm font-medium text-white hover:bg-brand-hover disabled:opacity-60"
              >
                {saving ? "Зберігаємо..." : editor.id ? "Зберегти зміни" : "Створити статтю"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
