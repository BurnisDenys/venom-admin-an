"use client";

import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Award,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { PillButton } from "@/components/ui/PillButton";
import type { Doctor } from "@/lib/types";
import { cn, getInitials } from "@/lib/utils";

type DoctorFormState = {
  fullName: string;
  shortRole: string;
  focus: string;
  specialtyBadge: string;
  experienceYears: string;
  education: string;
  bio: string;
  reviewNote: string;
  languages: string;
  active: boolean;
};

const EMPTY_FORM: DoctorFormState = {
  fullName: "",
  shortRole: "",
  focus: "",
  specialtyBadge: "",
  experienceYears: "",
  education: "",
  bio: "",
  reviewNote: "",
  languages: "Українська",
  active: true,
};

function doctorToForm(doctor: Doctor): DoctorFormState {
  return {
    fullName: doctor.fullName,
    shortRole: doctor.shortRole,
    focus: doctor.focus,
    specialtyBadge: doctor.specialtyBadge,
    experienceYears: doctor.experienceYears !== null ? String(doctor.experienceYears) : "",
    education: doctor.education ?? "",
    bio: doctor.bio,
    reviewNote: doctor.reviewNote,
    languages: doctor.languages.join(", "),
    active: doctor.active,
  };
}

export function DoctorsManager({
  initialDoctors,
  initialHealthFilter = "all",
  initialCreateOpen = false,
}: {
  initialDoctors: Doctor[];
  initialHealthFilter?: "all" | "no-photo" | "no-certs";
  initialCreateOpen?: boolean;
}) {
  const [doctors, setDoctors] = useState<Doctor[]>(initialDoctors);
  const [searchQuery, setSearchQuery] = useState("");
  const [directionFilter, setDirectionFilter] = useState<string>("all");
  const [healthFilter, setHealthFilter] = useState<"all" | "no-photo" | "no-certs">(
    initialHealthFilter
  );
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [editorOpen, setEditorOpen] = useState(initialCreateOpen);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<DoctorFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Certificate manager state
  const [certDoctorId, setCertDoctorId] = useState<string | null>(null);
  const [certTitle, setCertTitle] = useState("");
  const [certIssuer, setCertIssuer] = useState("");
  const [certYear, setCertYear] = useState(String(new Date().getFullYear()));
  const [certDesc, setCertDesc] = useState("");
  const [certFiles, setCertFiles] = useState<File[]>([]);
  const [uploadingCert, setUploadingCert] = useState(false);
  const [uploadingPortraitId, setUploadingPortraitId] = useState<string | null>(null);
  const [editingCert, setEditingCert] = useState<{
    id: string;
    title: string;
    issuer: string;
    year: string;
    description: string;
  } | null>(null);
  const [savingCertEdit, setSavingCertEdit] = useState(false);
  const certFileInputRef = useRef<HTMLInputElement>(null);

  const editingDoctor = editingId ? doctors.find((d) => d.id === editingId) ?? null : null;
  const certDoctor = certDoctorId ? doctors.find((d) => d.id === certDoctorId) ?? null : null;

  const directions = useMemo(() => {
    const set = new Set<string>();
    for (const doc of doctors) {
      if (doc.specialtyBadge.trim()) set.add(doc.specialtyBadge.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "uk"));
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (healthFilter === "no-photo" && doc.portraitUrl) return false;
      if (healthFilter === "no-certs" && doc.certificates.length > 0) return false;
      if (directionFilter !== "all" && doc.specialtyBadge.trim() !== directionFilter) {
        return false;
      }
      if (q) {
        const hay = [
          doc.fullName,
          doc.shortRole,
          doc.specialtyBadge,
          doc.focus,
          doc.bio,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [doctors, directionFilter, healthFilter, searchQuery]);

  const refreshDoctors = async () => {
    const res = await fetch("/api/admin/doctors");
    if (!res.ok) return;
    const data = (await res.json()) as { doctors: Doctor[] };
    setDoctors(data.doctors);
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setEditorOpen(true);
    setFeedback(null);
  };

  const openEdit = (doctor: Doctor) => {
    setEditingId(doctor.id);
    setForm(doctorToForm(doctor));
    setEditorOpen(true);
    setFeedback(null);
  };

  const handleSaveDoctor = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);

    const expRaw = form.experienceYears.trim();
    const payload = {
      fullName: form.fullName.trim(),
      shortRole: form.shortRole.trim(),
      focus: form.focus.trim(),
      specialtyBadge: form.specialtyBadge.trim(),
      experienceYears: expRaw === "" ? null : Number(expRaw),
      education: form.education.trim(),
      bio: form.bio.trim(),
      reviewNote: form.reviewNote.trim(),
      languages: form.languages
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      active: form.active,
    };

    try {
      const url = editingId ? `/api/admin/doctors/${editingId}` : "/api/admin/doctors";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Не вдалося зберегти лікаря.");

      await refreshDoctors();
      setEditorOpen(false);
      setFeedback({
        type: "ok",
        text: editingId ? "Профіль лікаря оновлено." : "Лікаря додано.",
      });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Не вдалося зберегти лікаря.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDoctor = async (doctor: Doctor) => {
    if (!window.confirm(`Видалити лікаря ${doctor.fullName} та всі його сертифікати?`)) return;
    setFeedback(null);
    const res = await fetch(`/api/admin/doctors/${doctor.id}`, { method: "DELETE" });
    if (!res.ok) {
      setFeedback({ type: "err", text: "Не вдалося видалити лікаря." });
      return;
    }
    await refreshDoctors();
    setFeedback({ type: "ok", text: `Видалено: ${doctor.fullName}.` });
  };

  const handlePortraitChange = async (doctorId: string, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingPortraitId(doctorId);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/admin/doctors/${doctorId}/portrait`, {
        method: "POST",
        body: fd,
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Помилка завантаження фото.");
      await refreshDoctors();
      setFeedback({ type: "ok", text: "Фото лікаря оновлено." });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка завантаження фото.",
      });
    } finally {
      setUploadingPortraitId(null);
    }
  };

  const handleUploadCertificate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!certDoctorId || certFiles.length === 0) {
      setFeedback({ type: "err", text: "Оберіть хоча б один файл зображення сертифіката." });
      return;
    }

    setUploadingCert(true);
    setFeedback(null);
    try {
      for (let i = 0; i < certFiles.length; i++) {
        const file = certFiles[i];
        const fd = new FormData();
        fd.append("file", file);
        const suffix = certFiles.length > 1 ? ` (${i + 1})` : "";
        fd.append("title", `${certTitle.trim()}${suffix}`);
        fd.append("issuer", certIssuer.trim());
        fd.append("year", certYear);
        fd.append("description", certDesc.trim());

        const res = await fetch(`/api/admin/doctors/${certDoctorId}/certificates`, {
          method: "POST",
          body: fd,
        });
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        if (!res.ok) throw new Error(data?.error || "Не вдалося завантажити сертифікат.");
      }

      setCertTitle("");
      setCertIssuer("");
      setCertDesc("");
      setCertFiles([]);
      if (certFileInputRef.current) {
        certFileInputRef.current.value = "";
      }
      await refreshDoctors();
      setFeedback({
        type: "ok",
        text:
          certFiles.length > 1
            ? `Завантажено сертифікатів: ${certFiles.length}.`
            : "Сертифікат завантажено.",
      });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Не вдалося завантажити сертифікат.",
      });
    } finally {
      setUploadingCert(false);
    }
  };

  const handleRemovePortrait = async (doctorId: string) => {
    if (!window.confirm("Видалити фото цього лікаря?")) return;
    setUploadingPortraitId(doctorId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/doctors/${doctorId}/portrait`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Не вдалося видалити фото.");
      await refreshDoctors();
      setFeedback({ type: "ok", text: "Фото лікаря видалено." });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Помилка видалення фото.",
      });
    } finally {
      setUploadingPortraitId(null);
    }
  };

  const handleSaveCertEdit = async (doctorId: string) => {
    if (!editingCert) return;
    setSavingCertEdit(true);
    try {
      const res = await fetch(`/api/admin/doctors/${doctorId}/certificates/${editingCert.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editingCert.title.trim(),
          issuer: editingCert.issuer.trim(),
          year: Number(editingCert.year) || new Date().getFullYear(),
          description: editingCert.description.trim(),
        }),
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: "Не вдалося оновити сертифікат." });
        return;
      }
      setEditingCert(null);
      await refreshDoctors();
      setFeedback({ type: "ok", text: "Сертифікат оновлено." });
    } finally {
      setSavingCertEdit(false);
    }
  };

  const handleToggleCertPublic = async (doctorId: string, certId: string, nextPublic: boolean) => {
    const res = await fetch(`/api/admin/doctors/${doctorId}/certificates/${certId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublic: nextPublic }),
    });
    if (!res.ok) {
      setFeedback({ type: "err", text: "Не вдалося змінити видимість сертифіката." });
      return;
    }
    await refreshDoctors();
  };

  const handleMoveCert = async (doctorId: string, index: number, direction: -1 | 1) => {
    if (!certDoctor) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= certDoctor.certificates.length) return;
    const current = certDoctor.certificates[index];
    const swapWith = certDoctor.certificates[targetIndex];
    await Promise.all([
      fetch(`/api/admin/doctors/${doctorId}/certificates/${current.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sortOrder: targetIndex }),
      }),
      fetch(`/api/admin/doctors/${doctorId}/certificates/${swapWith.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sortOrder: index }),
      }),
    ]);
    await refreshDoctors();
  };

  const handleDeleteCertificate = async (doctorId: string, certId: string) => {
    if (!window.confirm("Видалити цей сертифікат?")) return;
    const res = await fetch(`/api/admin/doctors/${doctorId}/certificates/${certId}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      setFeedback({ type: "err", text: "Не вдалося видалити сертифікат." });
      return;
    }
    await refreshDoctors();
    setFeedback({ type: "ok", text: "Сертифікат видалено." });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Лікарі та сертифікати
          </h1>
          <p className="text-sm text-ink-muted">
            Керування профілями спеціалістів, фотографіями та сертифікатами на сайті.
          </p>
        </div>
        <PillButton variant="primary" size="md" dot={false} onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Додати лікаря
        </PillButton>
      </div>

      {/* Search & Direction Filter */}
      <div className="space-y-3 rounded-2xl border border-[#e4e7ec] bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Пошук лікаря за ПІБ, спеціальністю або напрямком..."
              className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-brand"
            />
          </div>

          <select
            value={directionFilter}
            onChange={(e) => setDirectionFilter(e.target.value)}
            aria-label="Фільтр за напрямком"
            className="h-10 rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-brand sm:col-span-4"
          >
            <option value="all">Усі напрямки ({doctors.length})</option>
            {directions.map((dir) => (
              <option key={dir} value={dir}>
                {dir}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#e4e7ec] pb-3">
          {(
            [
              { key: "all", label: "Усі профілі" },
              { key: "no-photo", label: `Без фото (${doctors.filter((d) => !d.portraitUrl).length})` },
              {
                key: "no-certs",
                label: `Без сертифікатів (${doctors.filter((d) => d.certificates.length === 0).length})`,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setHealthFilter(item.key)}
              className={cn(
                "cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                healthFilter === item.key
                  ? "bg-ink text-white"
                  : "bg-[#f9fafb] text-ink-secondary hover:bg-surface-muted"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {directions.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setDirectionFilter("all")}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                directionFilter === "all"
                  ? "bg-brand text-white"
                  : "bg-[#f9fafb] text-ink-secondary hover:bg-surface-muted"
              )}
            >
              Усі ({doctors.length})
            </button>
            {directions.map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => setDirectionFilter(dir)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                  directionFilter === dir
                    ? "bg-brand text-white"
                    : "bg-[#f9fafb] text-ink-secondary hover:bg-surface-muted"
                )}
              >
                {dir}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {feedback ? (
        <div
          className={`rounded-2xl px-4 py-3 text-sm font-medium ${
            feedback.type === "ok"
              ? "border border-success/30 bg-success/10 text-ink"
              : "border border-danger/30 bg-danger/10 text-danger"
          }`}
          role="status"
        >
          {feedback.text}
        </div>
      ) : null}

      {filteredDoctors.length === 0 ? (
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-10 text-center text-sm text-ink-muted">
          Лікарів за обраним фільтром не знайдено.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredDoctors.map((doctor) => (
            <div
              key={doctor.id}
              className="flex flex-col justify-between rounded-2xl border border-[#e4e7ec] bg-white p-5"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-brand-soft">
                    {doctor.portraitUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={doctor.portraitUrl}
                        alt={doctor.fullName}
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-lg font-semibold text-brand">
                        {getInitials(doctor.fullName)}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-base font-semibold text-ink">{doctor.fullName}</h2>
                    </div>
                    <p className="truncate text-xs text-ink-muted">{doctor.shortRole}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                        {doctor.specialtyBadge}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          doctor.active
                            ? "bg-success/10 text-success"
                            : "bg-surface-muted text-ink-muted"
                        }`}
                      >
                        {doctor.active ? "Активний" : "Прихований"}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-ink-body">
                  {doctor.focus}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e4e7ec] bg-[#f9fafb] px-3 py-1.5 text-xs font-medium text-ink hover:border-brand hover:text-brand">
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {uploadingPortraitId === doctor.id ? "Завантаження..." : "Змінити фото"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handlePortraitChange(doctor.id, e)}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setCertDoctorId(doctor.id);
                      setFeedback(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e7ec] bg-[#f9fafb] px-3 py-1.5 text-xs font-medium text-ink hover:border-brand hover:text-brand"
                  >
                    <Award className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    <span>Сертифікати ({doctor.certificates.length})</span>
                  </button>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#e4e7ec] pt-3">
                <Link
                  href={`/doctors/${doctor.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                >
                  Профіль на сайті
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </Link>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(doctor)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-muted hover:text-ink"
                    aria-label={`Редагувати ${doctor.fullName}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteDoctor(doctor)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-danger hover:bg-danger/10"
                    aria-label={`Видалити ${doctor.fullName}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Doctor Modal */}
      {editorOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/45 p-4 backdrop-blur-[2px]">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-ink">
                {editingId ? "Редагувати лікаря" : "Додати лікаря"}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e4e7ec] text-ink-secondary hover:bg-surface-muted"
                aria-label="Закрити вікно"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDoctor} className="mt-5 space-y-4">
              {editingDoctor ? (
                <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#e4e7ec] bg-[#f9fafb] p-3.5">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-brand-soft">
                    {editingDoctor.portraitUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={editingDoctor.portraitUrl}
                        alt={editingDoctor.fullName}
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-lg font-semibold text-brand">
                        {getInitials(editingDoctor.fullName)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e4e7ec] bg-white px-3 py-1.5 text-xs font-medium text-ink hover:border-brand hover:text-brand">
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {uploadingPortraitId === editingDoctor.id
                          ? "Завантаження..."
                          : editingDoctor.portraitUrl
                            ? "Змінити фото"
                            : "Додати фото"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handlePortraitChange(editingDoctor.id, e)}
                        className="hidden"
                      />
                    </label>
                    {editingDoctor.portraitUrl ? (
                      <button
                        type="button"
                        onClick={() => handleRemovePortrait(editingDoctor.id)}
                        disabled={uploadingPortraitId === editingDoctor.id}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#e4e7ec] bg-white px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger/5"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Видалити фото
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        setEditorOpen(false);
                        setCertDoctorId(editingDoctor.id);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e4e7ec] bg-white px-3 py-1.5 text-xs font-medium text-ink hover:border-brand hover:text-brand"
                    >
                      <Award className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                      Сертифікати ({editingDoctor.certificates.length})
                    </button>
                  </div>
                </div>
              ) : null}

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">ПІБ лікаря</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Посада / Роль</label>
                  <input
                    type="text"
                    required
                    value={form.shortRole}
                    onChange={(e) => setForm({ ...form, shortRole: e.target.value })}
                    placeholder="Лікар-кардіолог"
                    className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    Напрямок (бейдж)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.specialtyBadge}
                    onChange={(e) => setForm({ ...form, specialtyBadge: e.target.value })}
                    placeholder="Кардіологія / УЗД / Травматологія"
                    className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Спеціалізація / Обстеження
                </label>
                <input
                  type="text"
                  required
                  value={form.focus}
                  onChange={(e) => setForm({ ...form, focus: e.target.value })}
                  className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    Досвід (років)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={70}
                    value={form.experienceYears}
                    onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                    placeholder="Необов'язково"
                    className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Мови прийому</label>
                  <input
                    type="text"
                    value={form.languages}
                    onChange={(e) => setForm({ ...form, languages: e.target.value })}
                    placeholder="Українська, Англійська"
                    className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Біографія</label>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Освіта та підготовка
                </label>
                <textarea
                  rows={2}
                  value={form.education}
                  onChange={(e) => setForm({ ...form, education: e.target.value })}
                  placeholder="Напр.: Львівський національний медичний університет ім. Данила Галицького, інтернатура..."
                  className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Коментар / Відгук про лікаря
                </label>
                <input
                  type="text"
                  value={form.reviewNote}
                  onChange={(e) => setForm({ ...form, reviewNote: e.target.value })}
                  className="w-full rounded-xl border border-[#e4e7ec] px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="h-4 w-4 rounded accent-brand"
                />
                Показувати на публічному сайті
              </label>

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
                  {saving ? "Збереження..." : "Зберегти лікаря"}
                </PillButton>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Certificates Manager Modal */}
      {certDoctor ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/45 p-4 backdrop-blur-[2px]">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-ink">
                  Сертифікати — {certDoctor.fullName}
                </h2>
                <p className="text-xs text-ink-muted">
                  Завантажуйте JPG, PNG або WebP (до 5 МБ). Відображаються у профілі лікаря.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCertDoctorId(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e4e7ec] text-ink-secondary hover:bg-surface-muted"
                aria-label="Закрити вікно сертифікатів"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleUploadCertificate}
              className="mt-5 space-y-3 rounded-2xl border border-[#e4e7ec] bg-[#f9fafb] p-4"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Назва</label>
                  <input
                    type="text"
                    required
                    value={certTitle}
                    onChange={(e) => setCertTitle(e.target.value)}
                    placeholder="Диплом з УЗД судин"
                    className="w-full rounded-xl border border-[#e4e7ec] bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Видавець</label>
                  <input
                    type="text"
                    required
                    value={certIssuer}
                    onChange={(e) => setCertIssuer(e.target.value)}
                    placeholder="Медична академія"
                    className="w-full rounded-xl border border-[#e4e7ec] bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Рік</label>
                  <input
                    type="number"
                    required
                    min={1960}
                    max={new Date().getFullYear() + 1}
                    value={certYear}
                    onChange={(e) => setCertYear(e.target.value)}
                    className="w-full rounded-xl border border-[#e4e7ec] bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    Файли зображень (JPG, PNG, WebP — можна кілька)
                  </label>
                  <input
                    ref={certFileInputRef}
                    type="file"
                    required
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setCertFiles(Array.from(e.target.files ?? []))}
                    className="w-full rounded-xl border border-[#e4e7ec] bg-white px-3 py-1.5 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-brand-soft file:px-3 file:py-1 file:text-xs file:font-semibold file:text-brand"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Опис <span className="font-normal text-ink-muted">(необов&apos;язково)</span>
                </label>
                <input
                  type="text"
                  value={certDesc}
                  onChange={(e) => setCertDesc(e.target.value)}
                  placeholder="Додаткова примітка"
                  className="w-full rounded-xl border border-[#e4e7ec] bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none"
                />
              </div>

              <PillButton
                type="submit"
                variant="primary"
                size="sm"
                dot={false}
                disabled={uploadingCert}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {uploadingCert ? "Завантаження..." : "Завантажити сертифікат"}
              </PillButton>
            </form>

            <div className="mt-5">
              {certDoctor.certificates.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-muted">
                  Для цього лікаря ще не завантажено жодного сертифіката.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {certDoctor.certificates.map((cert, idx) => {
                    const isPub = cert.isPublic !== false;
                    return (
                      <div
                        key={cert.id}
                        className={cn(
                          "flex items-start gap-3 rounded-2xl border p-3 transition-opacity",
                          isPub ? "border-[#e4e7ec] bg-white" : "border-dashed border-slate-300 bg-slate-50 opacity-80"
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={cert.imageUrl}
                          alt={cert.title}
                          className="h-16 w-20 shrink-0 rounded-xl bg-surface-muted object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          {editingCert?.id === cert.id ? (
                            <div className="space-y-2">
                              <input
                                type="text"
                                value={editingCert.title}
                                onChange={(e) =>
                                  setEditingCert({ ...editingCert, title: e.target.value })
                                }
                                placeholder="Назва"
                                className="w-full rounded-lg border border-[#e4e7ec] px-2.5 py-1 text-xs focus:border-brand focus:outline-none"
                              />
                              <div className="grid grid-cols-3 gap-1.5">
                                <input
                                  type="text"
                                  value={editingCert.issuer}
                                  onChange={(e) =>
                                    setEditingCert({ ...editingCert, issuer: e.target.value })
                                  }
                                  placeholder="Видавець"
                                  className="col-span-2 rounded-lg border border-[#e4e7ec] px-2.5 py-1 text-xs focus:border-brand focus:outline-none"
                                />
                                <input
                                  type="number"
                                  value={editingCert.year}
                                  onChange={(e) =>
                                    setEditingCert({ ...editingCert, year: e.target.value })
                                  }
                                  placeholder="Рік"
                                  className="rounded-lg border border-[#e4e7ec] px-2 py-1 text-xs focus:border-brand focus:outline-none"
                                />
                              </div>
                              <input
                                type="text"
                                value={editingCert.description}
                                onChange={(e) =>
                                  setEditingCert({ ...editingCert, description: e.target.value })
                                }
                                placeholder="Опис"
                                className="w-full rounded-lg border border-[#e4e7ec] px-2.5 py-1 text-xs focus:border-brand focus:outline-none"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={savingCertEdit}
                                  onClick={() => handleSaveCertEdit(certDoctor.id)}
                                  className="cursor-pointer rounded-lg bg-brand px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-brand-hover"
                                >
                                  {savingCertEdit ? "..." : "Зберегти"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingCert(null)}
                                  className="cursor-pointer rounded-lg border border-[#e4e7ec] px-2.5 py-1 text-[11px] font-medium text-ink-secondary"
                                >
                                  Скасувати
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <p className="truncate text-sm font-semibold text-ink">{cert.title}</p>
                              <p className="truncate text-xs text-ink-muted">
                                {cert.issuer} · {cert.year}
                              </p>
                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleCertPublic(certDoctor.id, cert.id, !isPub)
                                  }
                                  className={cn(
                                    "inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                    isPub
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-slate-200 text-slate-600"
                                  )}
                                >
                                  {isPub ? (
                                    <Eye className="h-3 w-3" />
                                  ) : (
                                    <EyeOff className="h-3 w-3" />
                                  )}
                                  {isPub ? "Публічний" : "Прихований"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingCert({
                                      id: cert.id,
                                      title: cert.title,
                                      issuer: cert.issuer,
                                      year: String(cert.year),
                                      description: cert.description ?? "",
                                    })
                                  }
                                  title="Редагувати сертифікат"
                                  className="rounded p-1 text-ink-muted hover:bg-surface-muted hover:text-brand"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveCert(certDoctor.id, idx, -1)}
                                  title="Перемістити вище"
                                  className="rounded p-0.5 text-ink-muted hover:bg-surface-muted disabled:opacity-30"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === certDoctor.certificates.length - 1}
                                  onClick={() => handleMoveCert(certDoctor.id, idx, 1)}
                                  title="Перемістити нижче"
                                  className="rounded p-0.5 text-ink-muted hover:bg-surface-muted disabled:opacity-30"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCertificate(certDoctor.id, cert.id)}
                                  className="ml-auto inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-danger hover:underline"
                                >
                                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                                  Видалити
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
