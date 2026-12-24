"use client";

import { Archive, Bot, Check, Copy, Download, History, MessageSquareText, Plus, RefreshCw, RotateCcw, Search, Send, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { PillButton } from "@/components/ui/PillButton";
import type { AuditLogEntry, AutoReplySettings, Doctor, Lead, LeadMessage, LeadSource, LeadStatus, ServiceItem } from "@/lib/types";
import { cn, formatShortDate, getInitials } from "@/lib/utils";

const STATUS_TABS: Array<{ value: LeadStatus | "all"; label: string }> = [
  { value: "all", label: "Усі" },
  { value: "new", label: "Нові" },
  { value: "contacted", label: "В роботі" },
  { value: "scheduled", label: "Записані" },
  { value: "completed", label: "Завершені" },
  { value: "archived", label: "Архів" },
];

const SOURCE_LABELS: Record<LeadSource, string> = {
  booking_page: "Сторінка запису",
  home_form: "Форма на головній",
  contact_page: "Сторінка контактів",
  floating_drawer: "Швидкий віджет",
  manual_admin: "Додано вручну",
};

const STATUS_STYLES: Record<LeadStatus, string> = {
  new: "bg-brand-soft text-brand ring-1 ring-brand/25",
  contacted: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  scheduled: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  completed: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
  archived: "bg-slate-100 text-slate-400 ring-1 ring-slate-200",
};

const ROW_STYLES: Record<LeadStatus, string> = {
  new: "border-l-4 border-l-brand bg-blue-50/35 hover:bg-blue-50/60",
  contacted: "border-l-4 border-l-amber-400 bg-amber-50/25 hover:bg-amber-50/45",
  scheduled: "border-l-4 border-l-emerald-500 bg-emerald-50/25 hover:bg-emerald-50/45",
  completed: "border-l-4 border-l-slate-300 hover:bg-[#f9fafb]/80",
  archived: "border-l-4 border-l-slate-200 bg-slate-50/60 opacity-75 hover:opacity-100",
};

export function LeadsManager({
  initialLeads,
  services = [],
  doctors = [],
  initialAuditLogs = [],
  initialStatusFilter = "all",
  initialLeadId = null,
}: {
  initialLeads: Lead[];
  services?: ServiceItem[];
  doctors?: Doctor[];
  initialAuditLogs?: AuditLogEntry[];
  initialStatusFilter?: LeadStatus | "all";
  initialLeadId?: string | null;
}) {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [auditLogs] = useState<AuditLogEntry[]>(initialAuditLogs);
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "all">(initialStatusFilter);
  const [sourceFilter, setSourceFilter] = useState<LeadSource | "all">("all");
  const [query, setQuery] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [activeLeadId, setActiveLeadId] = useState<string | null>(initialLeadId);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Manual create lead modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newServiceId, setNewServiceId] = useState("");
  const [newDoctorId, setNewDoctorId] = useState("");
  const [newDate, setNewDate] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [creating, setCreating] = useState(false);

  // Inbox Chat & Auto-reply state
  const [viewMode, setViewMode] = useState<"chats" | "table">(initialLeadId ? "chats" : "chats");
  const [selectedChatId, setSelectedChatId] = useState<string | null>(
    initialLeadId ?? initialLeads[0]?.id ?? null
  );
  const [chatMessages, setChatMessages] = useState<LeadMessage[]>([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [replyChannel, setReplyChannel] = useState<"note" | "phone" | "messenger" | "email">("note");
  const [sendingReply, setSendingReply] = useState(false);

  const [autoReplyOpen, setAutoReplyOpen] = useState(false);
  const [autoReply, setAutoReply] = useState<AutoReplySettings>({
    enabled: true,
    subject: "Дякуємо за звернення до медичного центру VenOM",
    message:
      "Вітаємо! Ми отримали вашу заявку. Адміністратор медичного центру VenOM зв'яжеться з вами найближчим часом.",
    sendEmail: true,
  });
  const [savingAutoReply, setSavingAutoReply] = useState(false);

  useEffect(() => {
    fetch("/api/admin/auto-reply")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { settings?: AutoReplySettings } | null) => {
        if (data?.settings) setAutoReply(data.settings);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!selectedChatId) {
      setChatMessages([]);
      return;
    }
    setLoadingChat(true);
    fetch(`/api/admin/leads/${selectedChatId}/messages`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { messages?: LeadMessage[] } | null) => {
        setChatMessages(data?.messages ?? []);
      })
      .finally(() => setLoadingChat(false));

    // Automatically mark viewed "new" lead as "contacted" so notification badge clears
    const currentLead = leads.find((l) => l.id === selectedChatId);
    if (currentLead && currentLead.status === "new") {
      setLeads((prev) =>
        prev.map((l) => (l.id === selectedChatId ? { ...l, status: "contacted" } : l))
      );
      fetch(`/api/admin/leads/${selectedChatId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "contacted" }),
      })
        .then((res) => {
          if (res.ok) router.refresh();
        })
        .catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedChatId]);

  const handleSendChatReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedChatId || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await fetch(`/api/admin/leads/${selectedChatId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyText.trim(), channel: replyChannel }),
      });
      const data = (await res.json().catch(() => null)) as { messages?: LeadMessage[] } | null;
      if (res.ok && data?.messages) {
        setChatMessages(data.messages);
        setReplyText("");
        setLeads((prev) =>
          prev.map((l) =>
            l.id === selectedChatId && l.status === "new" ? { ...l, status: "contacted" } : l
          )
        );
        router.refresh();
      }
    } finally {
      setSendingReply(false);
    }
  };

  const handleSaveAutoReply = async (e: FormEvent) => {
    e.preventDefault();
    setSavingAutoReply(true);
    try {
      const res = await fetch("/api/admin/auto-reply", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(autoReply),
      });
      const data = (await res.json().catch(() => null)) as {
        settings?: AutoReplySettings;
        error?: string;
      } | null;
      if (res.ok && data?.settings) {
        setAutoReply(data.settings);
        setAutoReplyOpen(false);
        setMessage("Налаштування автовідповіді збережено.");
      } else if (data?.error) {
        setMessage(data.error);
      }
    } finally {
      setSavingAutoReply(false);
    }
  };

  const refreshLeads = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/leads");
      if (res.ok) {
        const data = (await res.json()) as { leads: Lead[] };
        setLeads(data.leads);
      }
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      fetch("/api/admin/leads")
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { leads?: Lead[] } | null) => {
          if (data?.leads) setLeads(data.leads);
        })
        .catch(() => undefined);
    }, 30_000);
    return () => clearInterval(timer);
  }, []);

  const handleCreateManualLead = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreating(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: newName.trim(),
          phone: newPhone.trim(),
          email: newEmail.trim() || undefined,
          serviceId: newServiceId || undefined,
          doctorId: newDoctorId || undefined,
          preferredDate: newDate || undefined,
          message: newMessage.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => null)) as { lead?: Lead; error?: string } | null;
      if (!res.ok || !data?.lead) {
        throw new Error(data?.error || "Не вдалося створити заявку.");
      }
      setLeads((prev) => [data.lead!, ...prev]);
      setCreateOpen(false);
      setNewName("");
      setNewPhone("");
      setNewEmail("");
      setNewServiceId("");
      setNewDoctorId("");
      setNewDate("");
      setNewMessage("");
      setMessage("Заявку додано в базу даних.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Помилка створення.");
    } finally {
      setCreating(false);
    }
  };

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: leads.length,
      new: 0,
      contacted: 0,
      scheduled: 0,
      completed: 0,
      archived: 0,
    };
    for (const l of leads) {
      counts[l.status] = (counts[l.status] ?? 0) + 1;
    }
    return counts;
  }, [leads]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== "all" && lead.status !== statusFilter) return false;
      if (sourceFilter !== "all" && lead.source !== sourceFilter) return false;
      if (q) {
        const hay = [
          lead.fullName,
          lead.phone,
          lead.email,
          lead.serviceName,
          lead.doctorName,
          lead.subject,
          lead.message,
          lead.notes,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, query, sourceFilter, statusFilter]);

  const activeLead = useMemo(
    () => (activeLeadId ? leads.find((l) => l.id === activeLeadId) ?? null : null),
    [activeLeadId, leads]
  );

  const updateLead = async (id: string, payload: { status?: LeadStatus; notes?: string }) => {
    setSavingId(id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Не вдалося оновити заявку.");
      const data = (await res.json()) as { lead: Lead };
      setLeads((prev) => prev.map((item) => (item.id === id ? data.lead : item)));
      setMessage("Збережено.");
    } catch {
      setMessage("Не вдалося зберегти зміни.");
    } finally {
      setSavingId(null);
    }
  };

  const handleCopyPhone = async (id: string, phone: string) => {
    await navigator.clipboard.writeText(phone);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const archiveLead = async (lead: Lead) => {
    const nextStatus: LeadStatus = lead.status === "archived" ? "new" : "archived";
    await updateLead(lead.id, { status: nextStatus });
    setMessage(
      nextStatus === "archived"
        ? `Заявку від ${lead.fullName} переміщено в архів.`
        : `Заявку від ${lead.fullName} відновлено з архіву.`
    );
  };

  const exportCsv = () => {
    const headers = [
      "Дата",
      "Пацієнт",
      "Телефон",
      "Email",
      "Послуга",
      "Лікар",
      "Джерело",
      "Статус",
      "Бажана дата",
      "Повідомлення",
      "Нотатки менеджера",
    ];
    const rows = filtered.map((lead) =>
      [
        lead.createdAt,
        lead.fullName,
        lead.phone,
        lead.email ?? "",
        lead.serviceName ?? lead.subject ?? "",
        lead.doctorName ?? "",
        SOURCE_LABELS[lead.source] ?? lead.source,
        STATUS_TABS.find((t) => t.value === lead.status)?.label ?? lead.status,
        lead.preferredDate ?? "",
        lead.message ?? "",
        lead.notes ?? "",
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(",")
    );

    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `venom-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink">Заявки пацієнтів</h1>
            <p className="text-sm text-ink-muted">
              Обробка записів на прийом, статуси та внутрішні нотатки адміністраторів.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 self-start whitespace-nowrap rounded-full bg-brand px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-brand-hover sm:self-auto"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Додати заявку</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-[#e4e7ec] bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode("chats")}
              className={cn(
                "cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                viewMode === "chats" ? "bg-ink text-white" : "text-ink-secondary hover:text-ink"
              )}
            >
              Діалоги
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                viewMode === "table" ? "bg-ink text-white" : "text-ink-secondary hover:text-ink"
              )}
            >
              Таблиця
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAutoReplyOpen(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#e4e7ec] bg-white px-3.5 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
          >
            <Bot className="h-3.5 w-3.5 text-brand" />
            <span>Автовідповідь ({autoReply.enabled ? "Увімк." : "Вимк."})</span>
          </button>

          <button
            type="button"
            onClick={refreshLeads}
            disabled={refreshing}
            className="inline-flex h-9 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#e4e7ec] bg-white px-3.5 text-xs font-semibold text-ink hover:bg-surface-muted disabled:opacity-50"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
            <span>Оновити</span>
          </button>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-9 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#e4e7ec] bg-white px-3.5 text-xs font-semibold text-ink hover:bg-surface-muted"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Експорт CSV ({filtered.length})</span>
          </button>
        </div>
      </div>

      {/* Quick Counter Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const count = statusCounts[tab.value] ?? 0;
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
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
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-[#e4e7ec] bg-white p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-8">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Пошук за ім'ям, телефоном, послугою або нотаткою..."
            className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-brand"
          />
        </div>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value as LeadSource | "all")}
          aria-label="Фільтр за джерелом"
          className="h-10 rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-brand sm:col-span-4"
        >
          <option value="all">Усі джерела</option>
          <option value="booking_page">Сторінка запису</option>
          <option value="home_form">Форма на головній</option>
          <option value="contact_page">Сторінка контактів</option>
          <option value="floating_drawer">Швидкий віджет</option>
          <option value="manual_admin">Додано вручну</option>
        </select>
      </div>

      {message ? (
        <p className="text-xs font-medium text-brand">{message}</p>
      ) : null}

      {/* Two-pane Chat / Inbox View */}
      {viewMode === "chats" ? (
        <div className="grid min-h-[540px] overflow-hidden rounded-2xl border border-[#e4e7ec] bg-white lg:grid-cols-12">
          {/* Left: Conversation list */}
          <div className="border-b border-[#e4e7ec] lg:col-span-4 lg:border-b-0 lg:border-r">
            <div className="max-h-[540px] divide-y divide-[#f2f4f7] overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="p-8 text-center text-xs text-ink-muted">
                  Повідомлень не знайдено.
                </div>
              ) : (
                filtered.map((lead) => {
                  const isSelected = lead.id === selectedChatId;
                  return (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() => setSelectedChatId(lead.id)}
                      className={cn(
                        "flex w-full cursor-pointer items-start gap-3 px-4 py-3.5 text-left transition-colors",
                        isSelected ? "bg-brand-soft/45" : "hover:bg-[#f9fafb]"
                      )}
                    >
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                        {getInitials(lead.fullName)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold text-ink">
                            {lead.fullName}
                          </span>
                          <span className="shrink-0 text-[11px] text-ink-muted">
                            {formatShortDate(lead.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-ink-secondary">
                          {lead.serviceName || lead.subject || SOURCE_LABELS[lead.source]}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                              STATUS_STYLES[lead.status]
                            )}
                          >
                            {STATUS_TABS.find((t) => t.value === lead.status)?.label ?? lead.status}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Active Conversation */}
          <div className="flex flex-col lg:col-span-8">
            {(() => {
              const current = filtered.find((l) => l.id === selectedChatId) ?? filtered[0];
              if (!current) {
                return (
                  <div className="flex flex-1 items-center justify-center p-10 text-sm text-ink-muted">
                    Оберіть діалог зі списку зліва.
                  </div>
                );
              }
              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e7ec] bg-[#fcfcfd] px-5 py-3.5">
                    <div>
                      <h3 className="text-base font-semibold text-ink">{current.fullName}</h3>
                      <p className="text-xs text-ink-muted">
                        {current.phone}
                        {current.email ? ` · ${current.email}` : ""} ·{" "}
                        {SOURCE_LABELS[current.source]}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={current.status}
                        onChange={(e) =>
                          updateLead(current.id, { status: e.target.value as LeadStatus })
                        }
                        className={cn(
                          "h-8 rounded-full px-3 text-xs font-semibold outline-none",
                          STATUS_STYLES[current.status]
                        )}
                      >
                        {STATUS_TABS.filter((t) => t.value !== "all").map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(current.id, current.phone)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#e4e7ec] bg-white px-3 text-xs font-medium text-ink hover:border-brand"
                      >
                        <Copy className="h-3 w-3" />
                        {copiedId === current.id ? "Скопійовано" : "Телефон"}
                      </button>
                    </div>
                  </div>

                  {/* Thread messages */}
                  <div className="flex-1 space-y-3 overflow-y-auto bg-[#f9fafb] p-5 max-h-[360px]">
                    <div className="rounded-2xl border border-[#e4e7ec] bg-white p-3.5 text-xs text-ink-secondary">
                      <p className="font-semibold text-ink">
                        Первинна заявка ({formatShortDate(current.createdAt)})
                      </p>
                      <p className="mt-1">
                        {current.message || current.subject || "Запис через форму на сайті"}
                      </p>
                      {current.serviceName ? (
                        <p className="mt-1 text-brand">Послуга: {current.serviceName}</p>
                      ) : null}
                      {current.doctorName ? (
                        <p className="text-ink-muted">Лікар: {current.doctorName}</p>
                      ) : null}
                    </div>

                    {loadingChat ? (
                      <p className="text-center text-xs text-ink-muted">Завантаження історії...</p>
                    ) : (
                      chatMessages.map((m) => (
                        <div
                          key={m.id}
                          className={cn(
                            "flex flex-col max-w-[82%] rounded-2xl px-4 py-2.5 text-xs",
                            m.sender === "patient"
                              ? "self-start border border-[#e4e7ec] bg-white text-ink"
                              : m.sender === "auto"
                                ? "ml-auto border border-brand/20 bg-brand-soft/60 text-brand-navy"
                                : "ml-auto bg-ink text-white"
                          )}
                        >
                          <div className="flex items-center justify-between gap-3 text-[10px] opacity-75">
                            <span className="font-semibold">{m.authorName}</span>
                            <span>{m.channel}</span>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed">
                            {m.body}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Reply Composer */}
                  <form
                    onSubmit={handleSendChatReply}
                    className="flex flex-wrap items-center gap-2 border-t border-[#e4e7ec] bg-white p-3.5"
                  >
                    <select
                      value={replyChannel}
                      onChange={(e) =>
                        setReplyChannel(
                          e.target.value as "note" | "phone" | "messenger" | "email"
                        )
                      }
                      className="h-9 rounded-xl border border-[#e4e7ec] bg-[#f9fafb] px-2.5 text-xs font-medium text-ink outline-none"
                    >
                      <option value="note">Нотатка</option>
                      <option value="phone">Дзвінок</option>
                      <option value="messenger">Viber / Telegram</option>
                      <option value="email">Email</option>
                    </select>
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Напишіть відповідь або занотуйте результат розмови..."
                      className="h-9 min-w-[200px] flex-1 rounded-xl border border-[#e4e7ec] px-3 text-xs outline-none focus:border-brand"
                    />
                    <button
                      type="submit"
                      disabled={sendingReply || !replyText.trim()}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Надіслати
                    </button>
                  </form>
                </>
              );
            })()}
          </div>
        </div>
      ) : (
        /* Table */
      <div className="overflow-hidden rounded-2xl border border-[#e4e7ec] bg-white">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-muted">
            Заявок за обраними критеріями не знайдено.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#e4e7ec] bg-[#f9fafb] text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  <th className="px-4 py-3">Пацієнт</th>
                  <th className="px-4 py-3">Запит / Лікар</th>
                  <th className="px-4 py-3">Джерело</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-4 py-3">Нотатки менеджера</th>
                  <th className="px-4 py-3 text-right">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e4e7ec]">
                {filtered.map((lead) => {
                  const draftValue = noteDrafts[lead.id] ?? lead.notes;
                  return (
                    <tr key={lead.id} className={cn("align-top transition-colors", ROW_STYLES[lead.status])}>
                      <td className="px-4 py-3.5">
                        <p className="inline-flex items-center gap-2 font-semibold text-ink">
                          {lead.status === "new" ? (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-brand" title="Нова (не переглянута)" />
                          ) : null}
                          <span>{lead.fullName}</span>
                        </p>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-body">
                          <span>{lead.phone}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyPhone(lead.id, lead.phone)}
                            title="Скопіювати телефон"
                            className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded text-ink-muted hover:bg-white hover:text-brand"
                          >
                            {copiedId === lead.id ? (
                              <Check className="h-3 w-3 text-success" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                        {lead.email ? (
                          <p className="text-xs text-ink-muted">{lead.email}</p>
                        ) : null}
                        <p className="mt-1 text-[11px] text-ink-muted">
                          {formatShortDate(lead.createdAt)}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-medium text-ink">
                          {lead.serviceName || lead.subject || "Загальний запит"}
                        </p>
                        {lead.doctorName ? (
                          <p className="text-xs text-brand">Лікар: {lead.doctorName}</p>
                        ) : null}
                        {lead.preferredDate ? (
                          <p className="text-xs text-ink-muted">Бажано: {lead.preferredDate}</p>
                        ) : null}
                        {lead.message ? (
                          <p className="mt-1 line-clamp-2 max-w-xs text-xs text-ink-body">
                            {lead.message}
                          </p>
                        ) : null}
                      </td>

                      <td className="px-4 py-3.5 text-xs text-ink-muted">
                        {SOURCE_LABELS[lead.source] ?? lead.source}
                      </td>

                      <td className="px-4 py-3.5">
                        <select
                          aria-label={`Статус для ${lead.fullName}`}
                          value={lead.status}
                          disabled={savingId === lead.id}
                          onChange={(e) =>
                            updateLead(lead.id, { status: e.target.value as LeadStatus })
                          }
                          className={`rounded-full px-3 py-1 text-xs font-semibold outline-none ${STATUS_STYLES[lead.status]}`}
                        >
                          {STATUS_TABS.filter((opt) => opt.value !== "all").map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-start gap-2">
                          <textarea
                            rows={2}
                            value={draftValue}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [lead.id]: e.target.value,
                              }))
                            }
                            placeholder="Додати нотатку менеджера..."
                            className="w-48 rounded-lg border border-[#e4e7ec] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand"
                          />
                          {draftValue !== lead.notes ? (
                            <button
                              type="button"
                              disabled={savingId === lead.id}
                              onClick={() => updateLead(lead.id, { notes: draftValue })}
                              className="rounded-lg bg-brand px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark disabled:opacity-50"
                            >
                              Зберегти
                            </button>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setActiveLeadId(lead.id)}
                            aria-label={`Деталі заявки ${lead.fullName}`}
                            title="Деталі та нотатки"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-brand-soft hover:text-brand"
                          >
                            <MessageSquareText className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => archiveLead(lead)}
                            aria-label={
                              lead.status === "archived"
                                ? `Відновити заявку ${lead.fullName}`
                                : `Архівувати заявку ${lead.fullName}`
                            }
                            title={lead.status === "archived" ? "Відновити з архіву" : "В архів (без видалення)"}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-amber-50 hover:text-amber-700"
                          >
                            {lead.status === "archived" ? (
                              <RotateCcw className="h-4 w-4" />
                            ) : (
                              <Archive className="h-4 w-4" />
                            )}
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
      )}

      {/* Auto-Reply Settings Modal */}
      {autoReplyOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-ink">Налаштування автовідповіді</h2>
                <p className="text-xs text-ink-muted">
                  Автоматична відповідь пацієнту одразу після заповнення форми на сайті.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAutoReplyOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e4e7ec] text-ink-muted hover:text-ink"
                aria-label="Закрити"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAutoReply} className="mt-5 space-y-4">
              <label className="flex items-center justify-between gap-3 rounded-2xl border border-[#e4e7ec] bg-[#f9fafb] px-4 py-3 text-sm font-medium text-ink">
                <span>Увімкнути автовідповідь на нові заявки</span>
                <input
                  type="checkbox"
                  checked={autoReply.enabled}
                  onChange={(e) =>
                    setAutoReply((prev) => ({ ...prev, enabled: e.target.checked }))
                  }
                  className="h-4 w-4 accent-brand"
                />
              </label>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Тема листа / повідомлення</label>
                <input
                  type="text"
                  value={autoReply.subject}
                  onChange={(e) =>
                    setAutoReply((prev) => ({ ...prev, subject: e.target.value }))
                  }
                  className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Текст автовідповіді</label>
                <textarea
                  rows={4}
                  required
                  value={autoReply.message}
                  onChange={(e) =>
                    setAutoReply((prev) => ({ ...prev, message: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#e4e7ec] p-3 text-sm outline-none focus:border-brand"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-ink-secondary">
                <input
                  type="checkbox"
                  checked={autoReply.sendEmail}
                  onChange={(e) =>
                    setAutoReply((prev) => ({ ...prev, sendEmail: e.target.checked }))
                  }
                  className="h-4 w-4 accent-brand"
                />
                <span>Надсилати на Email пацієнта, якщо вказано адресу</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <PillButton
                  variant="outline"
                  size="md"
                  dot={false}
                  onClick={() => setAutoReplyOpen(false)}
                >
                  Скасувати
                </PillButton>
                <PillButton
                  type="submit"
                  variant="primary"
                  size="md"
                  dot={false}
                  disabled={savingAutoReply}
                >
                  {savingAutoReply ? "Збереження..." : "Зберегти"}
                </PillButton>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Lead Detail & Manager Notes Modal */}
      {activeLead ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/40 p-4 backdrop-blur-[2px]">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-ink">{activeLead.fullName}</h2>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-ink-muted">
                  <span>{activeLead.phone}</span>
                  <button
                    type="button"
                    onClick={() => handleCopyPhone(`modal-${activeLead.id}`, activeLead.phone)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#e4e7ec] px-2 py-0.5 text-[11px] font-medium text-ink hover:border-brand/40 hover:text-brand"
                  >
                    {copiedId === `modal-${activeLead.id}` ? (
                      <>
                        <Check className="h-3 w-3 text-success" />
                        Скопійовано
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Копіювати
                      </>
                    )}
                  </button>
                  {activeLead.email ? <span>· {activeLead.email}</span> : null}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveLeadId(null)}
                className="rounded-lg p-1 text-ink-muted hover:bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl bg-[#f9fafb] p-4 text-xs">
              <p>
                <span className="font-semibold text-ink">Послуга:</span>{" "}
                {activeLead.serviceName || activeLead.subject || "Загальний запит"}
              </p>
              {activeLead.doctorName ? (
                <p>
                  <span className="font-semibold text-ink">Лікар:</span> {activeLead.doctorName}
                </p>
              ) : null}
              {activeLead.preferredDate ? (
                <p>
                  <span className="font-semibold text-ink">Бажана дата:</span>{" "}
                  {activeLead.preferredDate}
                </p>
              ) : null}
              {activeLead.message ? (
                <p>
                  <span className="font-semibold text-ink">Коментар пацієнта:</span>{" "}
                  {activeLead.message}
                </p>
              ) : null}
            </div>

            <div className="mt-4 space-y-3">
              <label className="block text-xs font-semibold text-ink">
                Статус заявки
                <select
                  value={activeLead.status}
                  onChange={(e) =>
                    updateLead(activeLead.id, { status: e.target.value as LeadStatus })
                  }
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-brand"
                >
                  {STATUS_TABS.filter((o) => o.value !== "all").map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-ink">
                Нотатки менеджера
                <textarea
                  rows={4}
                  value={noteDrafts[activeLead.id] ?? activeLead.notes}
                  onChange={(e) =>
                    setNoteDrafts((prev) => ({
                      ...prev,
                      [activeLead.id]: e.target.value,
                    }))
                  }
                  placeholder="Введіть результат дзвінка, час прийому, деталі..."
                  className="mt-1.5 w-full rounded-xl border border-[#e4e7ec] p-3 text-sm outline-none focus:border-brand"
                />
              </label>

              {/* Audit history for this lead */}
              <div className="rounded-2xl border border-[#e4e7ec] bg-[#f9fafb] p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <History className="h-3.5 w-3.5 text-brand" />
                  Історія змін заявки
                </p>
                {auditLogs.filter((log) => log.entityId === activeLead.id).length === 0 ? (
                  <p className="mt-1.5 text-[11px] text-ink-muted">
                    Створено {formatShortDate(activeLead.createdAt)} · Оновлено{" "}
                    {formatShortDate(activeLead.updatedAt)}
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-[11px] text-ink-body">
                    {auditLogs
                      .filter((log) => log.entityId === activeLead.id)
                      .slice(0, 6)
                      .map((log) => (
                        <li key={log.id} className="flex items-center justify-between gap-2">
                          <span className="truncate">
                            <span className="font-medium text-ink">{log.userEmail}</span> ·{" "}
                            {log.action}
                          </span>
                          <span className="shrink-0 text-ink-muted">
                            {formatShortDate(log.createdAt)}
                          </span>
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveLeadId(null)}
                className="rounded-full border border-[#e4e7ec] px-4 py-2 text-xs font-semibold text-ink-secondary hover:bg-surface-muted"
              >
                Закрити
              </button>
              <button
                type="button"
                disabled={savingId === activeLead.id}
                onClick={async () => {
                  await updateLead(activeLead.id, {
                    notes: noteDrafts[activeLead.id] ?? activeLead.notes,
                  });
                  setActiveLeadId(null);
                }}
                className="rounded-full bg-brand px-5 py-2 text-xs font-semibold text-white hover:bg-brand-dark disabled:opacity-50"
              >
                {savingId === activeLead.id ? "Збереження..." : "Зберегти нотатки"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Manual Create Lead Modal */}
      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/45 p-4 backdrop-blur-[2px]">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-ink">Нова заявка (телефон / рецепція)</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-ink-muted hover:bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateManualLead} className="mt-4 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">ПІБ пацієнта</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Іван Петренко"
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Телефон</label>
                  <input
                    type="tel"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+380671234567"
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Послуга</label>
                  <select
                    value={newServiceId}
                    onChange={(e) => setNewServiceId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-brand"
                  >
                    <option value="">Загальний запит</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Лікар</label>
                  <select
                    value={newDoctorId}
                    onChange={(e) => setNewDoctorId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-brand"
                  >
                    <option value="">Будь-який спеціаліст</option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Email (опційно)</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Бажана дата</label>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-brand"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Коментар</label>
                <textarea
                  rows={2}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  className="w-full rounded-xl border border-[#e4e7ec] p-3 text-sm outline-none focus:border-brand"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <PillButton variant="outline" size="md" dot={false} onClick={() => setCreateOpen(false)}>
                  Скасувати
                </PillButton>
                <PillButton type="submit" variant="primary" size="md" dot={false} disabled={creating}>
                  {creating ? "Збереження..." : "Створити заявку"}
                </PillButton>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
