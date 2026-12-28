"use client";

import {
  Archive,
  ArrowDownUp,
  Bot,
  Calendar,
  CalendarPlus,
  Check,
  Copy,
  Download,
  Globe,
  MessageSquare,
  MessageSquareText,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { PillButton } from "@/components/ui/PillButton";
import { filterDoctorsForService } from "@/lib/directions";
import type {
  AuditLogEntry,
  AutoReplySettings,
  Doctor,
  Lead,
  LeadMessage,
  LeadSource,
  LeadStatus,
  ServiceItem,
} from "@/lib/types";
import { cn, getInitials } from "@/lib/utils";

const STATUS_TABS: Array<{ value: LeadStatus | "all"; label: string }> = [
  { value: "all", label: "Усі заявки" },
  { value: "new", label: "Нові" },
  { value: "contacted", label: "В роботі" },
  { value: "scheduled", label: "Записані" },
  { value: "completed", label: "Завершені" },
  { value: "archived", label: "Архів" },
];

const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "Нова",
  contacted: "В роботі",
  scheduled: "Записаний",
  completed: "Завершена",
  archived: "Архів",
};

const SOURCE_LABELS: Record<LeadSource, string> = {
  booking_page: "Форма",
  home_form: "Форма",
  contact_page: "Форма",
  floating_drawer: "Швидкий чат",
  manual_admin: "Вручну",
};

type SourceFilterValue = "all" | "chat" | "form" | "manual";

const SOURCE_FILTER_OPTIONS: Array<{ value: SourceFilterValue; label: string }> = [
  { value: "all", label: "Усі джерела" },
  { value: "chat", label: "Швидкий чат" },
  { value: "form", label: "Форма" },
  { value: "manual", label: "Вручну" },
];

const STATUS_BADGE_STYLES: Record<LeadStatus, string> = {
  new: "bg-[#e8f0fe] text-[#0b63f6]",
  contacted: "bg-[#fff4e5] text-[#b54708]",
  scheduled: "bg-[#e8f8f0] text-[#067647]",
  completed: "bg-[#f2f4f7] text-[#475467]",
  archived: "bg-[#f5f6f8] text-[#6b7280]",
};

const STATUS_DOT_STYLES: Record<LeadStatus, string> = {
  new: "bg-[#0b63f6]",
  contacted: "bg-[#f79009]",
  scheduled: "bg-[#12b76a]",
  completed: "bg-[#98a2b3]",
  archived: "bg-[#cbd5e1]",
};

const AVATAR_TONES = [
  "bg-[#efe3b8] text-[#6b5310]",
  "bg-[#dfefcb] text-[#3b5c1a]",
  "bg-[#dceaf7] text-[#244f7a]",
  "bg-[#f3d9e6] text-[#7a2c53]",
  "bg-[#f6dccc] text-[#7d3e1f]",
  "bg-[#e4def7] text-[#4a3980]",
];

const CHANNEL_LABELS: Record<LeadMessage["channel"], string> = {
  web: "Чат",
  email: "Email",
  phone: "Дзвінок",
  messenger: "Месенджер",
  note: "Нотатка",
};

function getAvatarTone(key: string): string {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

function isCallablePhone(phone: string | undefined): boolean {
  if (!phone) return false;
  const trimmed = phone.trim();
  if (!trimmed || trimmed === "—") return false;
  return trimmed.replace(/\D/g, "").length >= 6;
}

function formatDisplayPhone(phone: string | undefined): string {
  if (!phone || !phone.trim() || phone.trim() === "—") return "—";
  return phone.trim();
}

function getServiceDisplay(lead: Lead): string {
  if (lead.serviceName?.trim()) return lead.serviceName.trim();
  const subj = lead.subject?.trim();
  if (subj && subj !== "Швидкий чат") return subj;
  return "Не обрано";
}

function matchesSourceFilter(lead: Lead, filter: SourceFilterValue): boolean {
  if (filter === "all") return true;
  if (filter === "chat") return lead.source === "floating_drawer";
  if (filter === "manual") return lead.source === "manual_admin";
  return (
    lead.source === "booking_page" ||
    lead.source === "home_form" ||
    lead.source === "contact_page"
  );
}

function formatTimeOnly(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("uk-UA", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}


function parsePreferredDateParts(preferredDate?: string): {
  date: string;
  time: string;
} {
  const now = new Date();
  const fallbackDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  if (!preferredDate) return { date: fallbackDate, time: "" };
  const dateMatch = preferredDate.match(/\d{4}-\d{2}-\d{2}/);
  const timeMatch = preferredDate.match(/\b(\d{2}:\d{2})\b/);
  return {
    date: dateMatch ? dateMatch[0] : fallbackDate,
    time: timeMatch ? timeMatch[1] : "",
  };
}

function parseServicePrice(priceLabel?: string): number {
  if (!priceLabel) return 0;
  const match = priceLabel.replace(/\s+/g, "").match(/\d+/);
  return match ? Number(match[0]) : 0;
}

function formatActivityDisplay(
  iso: string,
  nowMs: number
): { primary: string; secondary: string | null } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { primary: iso, secondary: null };

  const now = new Date(nowMs);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTarget = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfTarget) / 86_400_000);
  const time = formatTimeOnly(iso);

  if (diffDays === 0) {
    const diffMin = Math.max(0, Math.floor((nowMs - d.getTime()) / 60_000));
    if (diffMin < 1) return { primary: "Щойно", secondary: null };
    if (diffMin < 60) return { primary: `${diffMin} хв тому`, secondary: null };
    const diffHours = Math.floor(diffMin / 60);
    return { primary: `${diffHours} год тому`, secondary: null };
  }

  if (diffDays === 1) {
    return { primary: `Вчора, ${time}`, secondary: null };
  }

  if (diffDays > 1 && diffDays < 7) {
    const weekday = new Intl.DateTimeFormat("uk-UA", { weekday: "long" }).format(d);
    const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    return { primary: `${capitalized}, ${time}`, secondary: null };
  }

  if (diffDays >= 7 && diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    const label = weeks === 1 ? "тиждень тому" : `${weeks} тижні тому`;
    return { primary: label.charAt(0).toUpperCase() + label.slice(1), secondary: null };
  }

  if (diffDays >= 30 && diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    const label = months === 1 ? "місяць тому" : `${months} міс. тому`;
    return { primary: label.charAt(0).toUpperCase() + label.slice(1), secondary: null };
  }

  const years = Math.max(1, Math.floor(diffDays / 365));
  const label = years === 1 ? "рік тому" : `${years} р. тому`;
  return { primary: label.charAt(0).toUpperCase() + label.slice(1), secondary: null };
}

export function LeadsManager({
  initialLeads,
  services = [],
  doctors = [],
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
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "all">(initialStatusFilter);
  const [sourceFilter, setSourceFilter] = useState<SourceFilterValue>("all");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [filterOpen, setFilterOpen] = useState(false);
  const filterPopoverRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Slide-over chat drawer (kept mounted briefly for smooth close animation)
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(initialLeadId);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(Boolean(initialLeadId));
  const [chatMessages, setChatMessages] = useState<LeadMessage[]>([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Confirm to Calendar modal state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmServiceId, setConfirmServiceId] = useState("");
  const [confirmDoctorId, setConfirmDoctorId] = useState("");
  const [confirmDate, setConfirmDate] = useState("");
  const [confirmTime, setConfirmTime] = useState("");
  const [confirmPrice, setConfirmPrice] = useState("");
  const [confirmSlots, setConfirmSlots] = useState<
    Array<{ time: string; available: boolean; reason: "booked" | "google" | "past" | null }>
  >([]);
  const [loadingConfirmSlots, setLoadingConfirmSlots] = useState(false);
  const [confirmingToCal, setConfirmingToCal] = useState(false);

  const openLeadDrawer = (leadId: string) => {
    setSelectedLeadId(leadId);
    requestAnimationFrame(() => setDrawerOpen(true));
  };

  const closeLeadDrawer = () => {
    setDrawerOpen(false);
    setTimeout(() => {
      setSelectedLeadId(null);
    }, 260);
  };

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

  // Auto-reply modal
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
    const onOutsideClick = (e: MouseEvent) => {
      if (filterPopoverRef.current && !filterPopoverRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeLeadDrawer();
        setFilterOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const tick = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    if (!selectedLeadId) {
      setChatMessages([]);
      return;
    }
    const currentLead = leads.find((l) => l.id === selectedLeadId);
    if (currentLead?.source === "floating_drawer") {
      setLoadingChat(true);
      fetch(`/api/admin/leads/${selectedLeadId}/messages`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { messages?: LeadMessage[] } | null) => {
          setChatMessages(data?.messages ?? []);
        })
        .finally(() => setLoadingChat(false));
    } else {
      setChatMessages([]);
      setLoadingChat(false);
    }

    // Automatically mark viewed "new" lead as "contacted" so badge clears
    if (currentLead && currentLead.status === "new") {
      setLeads((prev) =>
        prev.map((l) => (l.id === selectedLeadId ? { ...l, status: "contacted" } : l))
      );
      fetch(`/api/admin/leads/${selectedLeadId}`, {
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
  }, [selectedLeadId]);

  useEffect(() => {
    if (selectedLeadId && !loadingChat && chatMessages.length > 0) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [selectedLeadId, chatMessages.length, loadingChat]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 2600);
    return () => clearTimeout(t);
  }, [message]);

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

  const handleSendChatReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedLeadId || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await fetch(`/api/admin/leads/${selectedLeadId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyText.trim(), channel: "web" }),
      });
      const data = (await res.json().catch(() => null)) as { messages?: LeadMessage[] } | null;
      if (res.ok && data?.messages) {
        setChatMessages(data.messages);
        setReplyText("");
        setLeads((prev) =>
          prev.map((l) =>
            l.id === selectedLeadId && l.status === "new" ? { ...l, status: "contacted" } : l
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
        setMessage("Автовідповідь збережено.");
      } else if (data?.error) {
        setMessage(data.error);
      }
    } finally {
      setSavingAutoReply(false);
    }
  };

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
      openLeadDrawer(data.lead.id);
      setCreateOpen(false);
      setNewName("");
      setNewPhone("");
      setNewEmail("");
      setNewServiceId("");
      setNewDoctorId("");
      setNewDate("");
      setNewMessage("");
      setMessage("Заявку додано.");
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
    const list = leads.filter((lead) => {
      if (statusFilter !== "all" && lead.status !== statusFilter) return false;
      if (!matchesSourceFilter(lead, sourceFilter)) return false;
      if (q) {
        const hay = [
          lead.fullName,
          lead.phone,
          lead.email,
          lead.serviceName,
          lead.doctorName,
          lead.message,
          SOURCE_LABELS[lead.source],
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      return sortOrder === "desc" ? tb - ta : ta - tb;
    });
  }, [leads, query, sourceFilter, statusFilter, sortOrder]);

  const selectedLead = useMemo(
    () => (selectedLeadId ? leads.find((l) => l.id === selectedLeadId) ?? null : null),
    [leads, selectedLeadId]
  );

  const confirmService = useMemo(
    () => services.find((s) => s.id === confirmServiceId) ?? null,
    [services, confirmServiceId]
  );
  const confirmFilteredDoctors = useMemo(
    () => filterDoctorsForService(doctors, confirmService?.title, confirmService?.category),
    [doctors, confirmService]
  );
  const confirmDuration = confirmService?.durationMin ?? 30;
  const confirmAutoPrice = parseServicePrice(confirmService?.priceLabel);

  useEffect(() => {
    setConfirmPrice(confirmAutoPrice > 0 ? String(confirmAutoPrice) : "");
  }, [confirmServiceId, confirmAutoPrice]);

  useEffect(() => {
    if (confirmDoctorId && !confirmFilteredDoctors.some((d) => d.id === confirmDoctorId)) {
      setConfirmDoctorId("");
    }
  }, [confirmDoctorId, confirmFilteredDoctors]);

  useEffect(() => {
    if (!confirmOpen || !confirmDate) return;
    let active = true;
    setLoadingConfirmSlots(true);
    fetch(
      `/api/calendar/slots?date=${encodeURIComponent(confirmDate)}&duration=${encodeURIComponent(String(confirmDuration))}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            slots?: Array<{
              time: string;
              available: boolean;
              reason: "booked" | "google" | "past" | null;
            }>;
          } | null
        ) => {
          if (!active) return;
          const list = data?.slots ?? [];
          setConfirmSlots(list);
          setConfirmTime((prev) => {
            if (prev && list.some((s) => s.time === prev && s.available)) return prev;
            return list.find((s) => s.available)?.time ?? "";
          });
        }
      )
      .finally(() => {
        if (active) setLoadingConfirmSlots(false);
      });
    return () => {
      active = false;
    };
  }, [confirmOpen, confirmDate, confirmDuration]);

  const openConfirmCalendarModal = (lead: Lead) => {
    const parsed = parsePreferredDateParts(lead.preferredDate);
    const matchedByName =
      !lead.serviceId && lead.subject && lead.subject !== "Швидкий чат"
        ? services.find(
            (s) => s.title.trim().toLowerCase() === lead.subject!.trim().toLowerCase()
          )?.id
        : undefined;
    setConfirmServiceId(lead.serviceId || matchedByName || services[0]?.id || "");
    setConfirmDoctorId(lead.doctorId || "");
    setConfirmDate(parsed.date);
    setConfirmTime(parsed.time);
    setConfirmOpen(true);
  };

  const handleConfirmToCalendar = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !confirmTime) {
      setMessage("Оберіть доступний час.");
      return;
    }
    setConfirmingToCal(true);
    try {
      const res = await fetch("/api/admin/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: selectedLead.fullName,
          phone: isCallablePhone(selectedLead.phone) ? selectedLead.phone : "Не вказано",
          email: selectedLead.email || undefined,
          serviceId: confirmServiceId || undefined,
          doctorId: confirmDoctorId || undefined,
          date: confirmDate,
          startTime: confirmTime,
          durationMin: confirmDuration,
          priceUah: Math.max(0, Number(confirmPrice) || 0),
          notes: selectedLead.message || undefined,
          leadId: selectedLead.id,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        appointment?: { googleEventId?: string };
        error?: string;
      } | null;
      if (!res.ok) {
        setMessage(data?.error || "Не вдалося додати у календар.");
        return;
      }
      await updateLead(selectedLead.id, { status: "scheduled" });
      setConfirmOpen(false);
      setMessage(
        data?.appointment?.googleEventId
          ? "Додано в календар та Google Calendar."
          : "Підтверджено та додано в календар."
      );
    } finally {
      setConfirmingToCal(false);
    }
  };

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
    if (!isCallablePhone(phone)) return;
    await navigator.clipboard.writeText(phone);
    setCopiedId(id);
    setMessage("Номер скопійовано.");
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const archiveLead = async (lead: Lead) => {
    const nextStatus: LeadStatus = lead.status === "archived" ? "new" : "archived";
    await updateLead(lead.id, { status: nextStatus });
    setMessage(nextStatus === "archived" ? "Переміщено в архів." : "Відновлено з архіву.");
  };

  const exportCsv = () => {
    const headers = [
      "Дата",
      "Пацієнт",
      "Телефон",
      "Email",
      "Джерело",
      "Послуга",
      "Лікар",
      "Бажана дата",
      "Статус",
      "Коментар",
    ];
    const rows = filtered.map((lead) =>
      [
        lead.createdAt,
        lead.fullName,
        lead.phone,
        lead.email ?? "",
        SOURCE_LABELS[lead.source] ?? lead.source,
        getServiceDisplay(lead),
        lead.doctorName ?? "",
        lead.preferredDate ?? "",
        STATUS_LABELS[lead.status] ?? lead.status,
        lead.message ?? "",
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
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-semibold tracking-tight text-[#0b0c0f]">
            Заявки пацієнтів
          </h1>
          {(statusCounts.new ?? 0) > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f0fe] px-2.5 py-0.5 text-xs font-semibold text-[#0b63f6]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0b63f6]" />
              {statusCounts.new} нових
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {message ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f8f0] px-2.5 py-1 text-xs font-medium text-[#067647]">
              <Check className="h-3.5 w-3.5" />
              {message}
            </span>
          ) : null}

          <button
            type="button"
            onClick={() => setAutoReplyOpen(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#e4e7ec] bg-white px-3.5 text-xs font-medium text-[#3b3f46] transition-colors hover:border-[#0b63f6]/40 hover:text-[#0b63f6]"
          >
            <Bot className="h-3.5 w-3.5 text-[#0b63f6]" />
            <span>Автовідповідь</span>
          </button>

          <button
            type="button"
            onClick={refreshLeads}
            disabled={refreshing}
            title="Оновити"
            aria-label="Оновити список"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#e4e7ec] bg-white text-[#475467] transition-colors hover:bg-[#f5f6f8] disabled:opacity-50"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
          </button>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0b0c0f] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#22262e]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Створити</span>
          </button>
        </div>
      </div>

      {/* Main Clean Table Card (Wix Contacts-inspired) */}
      <div className="rounded-2xl border border-[#e4e7ec] bg-white shadow-[0_1px_2px_rgba(11,12,15,0.03)]">
        {/* Table Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef0f3] px-4 py-3 sm:px-5">
          {/* Status Tabs: All / New / etc. */}
          <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {STATUS_TABS.map((tab) => {
              const count = statusCounts[tab.value] ?? 0;
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className={cn(
                    "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "border-[#0b0c0f] bg-[#0b0c0f] font-semibold text-white"
                      : "border-transparent bg-[#f5f6f8] text-[#475467] hover:bg-[#ebedf0] hover:text-[#0b0c0f]"
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-px text-[11px] tabular-nums",
                      active ? "bg-white/20 text-white" : "text-[#6b7280]"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Filter, Search & Export */}
          <div className="flex flex-wrap items-center gap-2">
            <div ref={filterPopoverRef} className="relative">
              <button
                type="button"
                onClick={() => setFilterOpen((v) => !v)}
                className={cn(
                  "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors",
                  sourceFilter !== "all"
                    ? "border-[#0b63f6]/40 bg-[#e8f0fe] text-[#0b63f6]"
                    : "border-[#e4e7ec] bg-white text-[#3b3f46] hover:bg-[#f5f6f8]"
                )}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>
                  {sourceFilter === "all"
                    ? "Фільтрувати"
                    : SOURCE_FILTER_OPTIONS.find((o) => o.value === sourceFilter)?.label}
                </span>
              </button>

              {filterOpen ? (
                <div className="absolute left-0 top-11 z-40 w-52 origin-top-left rounded-2xl border border-[#e4e7ec] bg-white p-1.5 shadow-[0_12px_32px_-8px_rgba(11,12,15,0.16)] animate-[popIn_180ms_cubic-bezier(0.22,1,0.36,1)]">
                  <p className="px-2.5 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wide text-[#6b7280]">
                    Джерело
                  </p>
                  {SOURCE_FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setSourceFilter(opt.value);
                        setFilterOpen(false);
                      }}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors",
                        sourceFilter === opt.value
                          ? "bg-[#e8f0fe] font-semibold text-[#0b63f6]"
                          : "text-[#3b3f46] hover:bg-[#f5f6f8]"
                      )}
                    >
                      <span>{opt.label}</span>
                      {sourceFilter === opt.value ? <Check className="h-3.5 w-3.5" /> : null}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9aa0a8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Пошук..."
                className="h-9 w-48 rounded-full border border-[#e4e7ec] bg-white pl-8.5 pr-3 text-xs text-[#0b0c0f] placeholder:text-[#9aa0a8] outline-none transition-colors focus:border-[#0b63f6] sm:w-56"
              />
            </div>

            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#e4e7ec] bg-white px-3.5 text-xs font-medium text-[#3b3f46] transition-colors hover:bg-[#f5f6f8]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Експорт</span>
            </button>
          </div>
        </div>

        {/* Clean Contacts-style Table */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f5f6f8] text-[#9aa0a8]">
              <Search className="h-4 w-4" />
            </div>
            <p className="mt-3 text-sm font-medium text-[#3b3f46]">Заявок не знайдено</p>
            <p className="mt-1 text-xs text-[#6b7280]">Спробуйте змінити фільтр або пошуковий запит</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-b-2xl">
            <table className="w-full min-w-[740px] text-left">
              <thead>
                <tr className="border-b border-[#eef0f3] bg-[#fafbfc] text-[12px] font-medium text-[#6b7280]">
                  <th className="w-16 py-3 pl-5 pr-2" aria-label="Аватар" />
                  <th className="px-3 py-3 font-medium">Ім&apos;я</th>
                  <th className="px-3 py-3 font-medium">Телефон</th>
                  <th className="px-3 py-3 font-medium">Джерело</th>
                  <th className="px-3 py-3 font-medium">Послуга</th>
                  <th className="px-3 py-3 font-medium">Статус</th>
                  <th className="px-3 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))}
                      className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#6b7280] hover:text-[#0b0c0f]"
                    >
                      <span>Активність</span>
                      <ArrowDownUp className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-3 pl-3 pr-5 text-right font-medium" aria-label="Дії" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f2f5] text-[13px]">
                {filtered.map((lead) => {
                  const isSelected = selectedLeadId === lead.id;
                  const callable = isCallablePhone(lead.phone);
                  const displayPhone = formatDisplayPhone(lead.phone);
                  const sourceLabel = SOURCE_LABELS[lead.source] ?? lead.source;
                  const serviceLabel = getServiceDisplay(lead);

                  return (
                    <tr
                      key={lead.id}
                      onClick={() => openLeadDrawer(lead.id)}
                      className={cn(
                        "group cursor-pointer transition-colors duration-150",
                        isSelected
                          ? "bg-[#f2f7ff]"
                          : lead.status === "new"
                            ? "bg-[#f8fbff]/70 hover:bg-[#f1f6ff]"
                            : "bg-white hover:bg-[#f8f9fb]"
                      )}
                    >
                      {/* Avatar */}
                      <td className="py-3 pl-5 pr-2">
                        <span
                          className={cn(
                            "inline-flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold",
                            getAvatarTone(lead.fullName || lead.id)
                          )}
                        >
                          {getInitials(lead.fullName)}
                        </span>
                      </td>

                      {/* Name */}
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <span className="whitespace-nowrap font-medium text-[#0b0c0f]">
                            {lead.fullName}
                          </span>
                          {lead.status === "new" ? (
                            <span
                              className="h-2 w-2 shrink-0 rounded-full bg-[#0b63f6]"
                              title="Нова заявка"
                            />
                          ) : null}
                        </div>
                      </td>

                      {/* Phone + Copy */}
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5 text-[#0b0c0f]">
                          <span className={cn(!callable && "text-[#9aa0a8]")}>{displayPhone}</span>
                          {callable ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopyPhone(lead.id, lead.phone);
                              }}
                              title="Скопіювати номер телефону"
                              aria-label={`Скопіювати номер ${lead.phone}`}
                              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#9aa0a8] transition-colors hover:bg-[#e8f0fe] hover:text-[#0b63f6]"
                            >
                              {copiedId === lead.id ? (
                                <Check className="h-3.5 w-3.5 text-[#12b76a]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          ) : null}
                        </div>
                      </td>

                      {/* Source */}
                      <td className="whitespace-nowrap px-3 py-3">
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#475467]">
                          {lead.source === "floating_drawer" ? (
                            <MessageSquare className="h-3.5 w-3.5 text-[#0b63f6]" />
                          ) : (
                            <Globe className="h-3.5 w-3.5 text-[#6b7280]" />
                          )}
                          {sourceLabel}
                        </span>
                      </td>

                      {/* Service */}
                      <td className="max-w-[200px] truncate px-3 py-3 text-xs">
                        <span
                          className={
                            serviceLabel !== "Не обрано"
                              ? "font-medium text-[#0b0c0f]"
                              : "text-[#9aa0a8]"
                          }
                        >
                          {serviceLabel}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                            STATUS_BADGE_STYLES[lead.status]
                          )}
                        >
                          <span
                            className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT_STYLES[lead.status])}
                          />
                          {STATUS_LABELS[lead.status]}
                        </span>
                      </td>

                      {/* Activity Date & Time */}
                      <td
                        className="whitespace-nowrap px-3 py-3 text-xs text-[#475467] tabular-nums"
                        title={new Date(lead.createdAt).toLocaleString("uk-UA")}
                      >
                        <span className="font-medium text-[#0b0c0f]">
                          {formatActivityDisplay(lead.createdAt, nowMs).primary}
                        </span>
                      </td>

                      {/* Action Button */}
                      <td className="py-3 pl-3 pr-5 text-right">
                        {lead.status !== "archived" && lead.status !== "completed" ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedLeadId(lead.id);
                              openConfirmCalendarModal(lead);
                            }}
                            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#0b63f6] px-3 text-xs font-semibold text-white transition-all duration-200 hover:bg-[#0646d4]"
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                            <span>В календар</span>
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Right Slide-Over Drawer: Lead Info + Chat / Notes */}
      {selectedLead ? (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Закрити панель"
            onClick={closeLeadDrawer}
            className={cn(
              "absolute inset-0 bg-[#05163f]/25 backdrop-blur-[1px] transition-opacity duration-250 ease-out",
              drawerOpen ? "opacity-100" : "opacity-0"
            )}
          />

          {/* Drawer Panel */}
          <aside
            className={cn(
              "relative z-10 flex h-full w-full max-w-[460px] flex-col border-l border-[#e4e7ec] bg-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              drawerOpen ? "translate-x-0" : "translate-x-full"
            )}
          >
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#eef0f3] px-5 py-4">
              <div className="flex min-w-0 items-center gap-3.5">
                <span
                  className={cn(
                    "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                    getAvatarTone(selectedLead.fullName || selectedLead.id)
                  )}
                >
                  {getInitials(selectedLead.fullName)}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold text-[#0b0c0f]">
                    {selectedLead.fullName}
                  </h2>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#475467]">
                    <span>{formatDisplayPhone(selectedLead.phone)}</span>
                    {isCallablePhone(selectedLead.phone) ? (
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(selectedLead.id, selectedLead.phone)}
                        title="Скопіювати номер"
                        className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded text-[#6b7280] transition-colors hover:bg-[#e8f0fe] hover:text-[#0b63f6]"
                      >
                        {copiedId === selectedLead.id ? (
                          <Check className="h-3 w-3 text-[#12b76a]" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#6b7280] tabular-nums">
                    {(() => {
                      const ts = formatActivityDisplay(selectedLead.createdAt, nowMs);
                      return ts.secondary ? `${ts.primary} · ${ts.secondary}` : ts.primary;
                    })()}
                  </p>
                  {selectedLead.email ? (
                    <p className="truncate text-xs text-[#6b7280]">{selectedLead.email}</p>
                  ) : null}
                </div>
              </div>

              <button
                type="button"
                onClick={closeLeadDrawer}
                aria-label="Закрити"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#6b7280] transition-colors hover:bg-[#f2f4f7] hover:text-[#0b0c0f]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Compact Status + Confirm to Calendar + Archive Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef0f3] bg-[#fafbfc] px-5 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#6b7280]">Статус:</span>
                <select
                  value={selectedLead.status}
                  disabled={savingId === selectedLead.id}
                  onChange={(e) =>
                    updateLead(selectedLead.id, { status: e.target.value as LeadStatus })
                  }
                  aria-label="Статус заявки"
                  className={cn(
                    "h-7 cursor-pointer rounded-full px-2.5 text-xs font-semibold outline-none",
                    STATUS_BADGE_STYLES[selectedLead.status]
                  )}
                >
                  {(["new", "contacted", "scheduled", "completed", "archived"] as LeadStatus[]).map(
                    (st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                {selectedLead.status !== "archived" && selectedLead.status !== "completed" ? (
                  <button
                    type="button"
                    onClick={() => openConfirmCalendarModal(selectedLead)}
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-[#0b63f6] px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#0646d4]"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    <span>В календар</span>
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => archiveLead(selectedLead)}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[#6b7280] transition-colors hover:bg-white hover:text-[#0b0c0f]"
                >
                  {selectedLead.status === "archived" ? (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Відновити</span>
                    </>
                  ) : (
                    <>
                      <Archive className="h-3.5 w-3.5" />
                      <span>В архів</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Structured Request Info (no "Внутрішні дані" block) */}
            <div className="border-b border-[#eef0f3] px-5 py-4">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                <div>
                  <dt className="flex items-center gap-1 text-[11px] text-[#6b7280]">
                    <Globe className="h-3 w-3" />
                    Джерело
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#0b0c0f]">
                    {SOURCE_LABELS[selectedLead.source] ?? selectedLead.source}
                  </dd>
                </div>

                <div>
                  <dt className="flex items-center gap-1 text-[11px] text-[#6b7280]">
                    <Calendar className="h-3 w-3" />
                    Бажана дата
                  </dt>
                  <dd className="mt-0.5 font-medium text-[#0b0c0f]">
                    {selectedLead.preferredDate || "Не вказано"}
                  </dd>
                </div>

                <div className="col-span-2">
                  <dt className="flex items-center gap-1 text-[11px] text-[#6b7280]">
                    <Stethoscope className="h-3 w-3" />
                    Послуга
                  </dt>
                  <dd
                    className={cn(
                      "mt-0.5",
                      getServiceDisplay(selectedLead) !== "Не обрано"
                        ? "font-semibold text-[#0b0c0f]"
                        : "text-[#9aa0a8]"
                    )}
                  >
                    {getServiceDisplay(selectedLead)}
                  </dd>
                </div>

                {selectedLead.doctorName ? (
                  <div className="col-span-2">
                    <dt className="flex items-center gap-1 text-[11px] text-[#6b7280]">
                      <UserRound className="h-3 w-3" />
                      Лікар
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#0b0c0f]">
                      {selectedLead.doctorName}
                    </dd>
                  </div>
                ) : null}
              </dl>

              {selectedLead.message ? (
                <div className="mt-3 rounded-xl bg-[#f5f6f8] px-3 py-2.5 text-xs">
                  <p className="font-semibold text-[#3b3f46]">Коментар</p>
                  <p className="mt-0.5 whitespace-pre-wrap leading-relaxed text-[#475467]">
                    {selectedLead.message}
                  </p>
                </div>
              ) : null}
            </div>

            {/* Chat for Quick Chat leads OR Internal Notes for Form leads */}
            {selectedLead.source === "floating_drawer" ? (
              <>
                <div className="flex items-center gap-2 px-5 pt-3.5 text-xs font-semibold text-[#0b0c0f]">
                  <MessageSquareText className="h-3.5 w-3.5 text-[#0b63f6]" />
                  <span>Чат із сайту</span>
                </div>

                <div className="mt-2 flex-1 space-y-2.5 overflow-y-auto bg-[#fafbfc] px-5 py-4">
                  {loadingChat ? (
                    <p className="py-10 text-center text-xs text-[#6b7280]">Завантаження чату...</p>
                  ) : chatMessages.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#9aa0a8]">
                      Повідомлень ще немає.
                    </p>
                  ) : (
                    chatMessages.map((m) => {
                      const isPatient = m.sender === "patient";
                      const isAuto = m.sender === "auto";
                      return (
                        <div
                          key={m.id}
                          className={cn(
                            "flex items-end gap-2",
                            isPatient ? "justify-start" : "justify-end"
                          )}
                        >
                          {!isPatient ? (
                            <span className="text-[10px] text-[#9aa0a8] tabular-nums">
                              {formatTimeOnly(m.createdAt)}
                            </span>
                          ) : null}

                          <div
                            className={cn(
                              "max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed",
                              isPatient
                                ? "rounded-bl-md border border-[#e4e7ec] bg-white text-[#0b0c0f]"
                                : isAuto
                                  ? "rounded-br-md border border-[#0b63f6]/15 bg-[#e8f0fe] text-[#05163f]"
                                  : "rounded-br-md bg-[#0b63f6] text-white"
                            )}
                          >
                            <p className="mb-0.5 text-[10px] font-semibold opacity-75">
                              {m.authorName}
                              {m.channel !== "web" ? ` · ${CHANNEL_LABELS[m.channel]}` : ""}
                            </p>
                            <p className="whitespace-pre-wrap">{m.body}</p>
                          </div>

                          {isPatient ? (
                            <span className="text-[10px] text-[#9aa0a8] tabular-nums">
                              {formatTimeOnly(m.createdAt)}
                            </span>
                          ) : null}
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Reply Composer */}
                <form
                  onSubmit={handleSendChatReply}
                  className="flex items-center gap-2 border-t border-[#eef0f3] bg-white p-3.5"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Написати відповідь..."
                    className="h-9 min-w-0 flex-1 rounded-xl border border-[#e4e7ec] bg-[#fafbfc] px-3 text-xs text-[#0b0c0f] placeholder:text-[#9aa0a8] outline-none focus:border-[#0b63f6] focus:bg-white"
                  />

                  <button
                    type="submit"
                    disabled={sendingReply || !replyText.trim()}
                    aria-label="Надіслати"
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#0b63f6] text-white transition-colors hover:bg-[#0646d4] disabled:opacity-45"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 flex-col px-5 py-4">
                <label
                  htmlFor="drawer-lead-notes"
                  className="flex items-center gap-2 text-xs font-semibold text-[#0b0c0f]"
                >
                  <MessageSquareText className="h-3.5 w-3.5 text-[#0b63f6]" />
                  <span>Нотатки адміністратора</span>
                </label>
                <p className="mt-1 text-[11px] text-[#6b7280]">
                  Внутрішній запис для команди (наприклад, результат дзвінка).
                </p>
                <textarea
                  id="drawer-lead-notes"
                  rows={5}
                  value={noteDrafts[selectedLead.id] ?? selectedLead.notes ?? ""}
                  onChange={(e) =>
                    setNoteDrafts((prev) => ({
                      ...prev,
                      [selectedLead.id]: e.target.value,
                    }))
                  }
                  placeholder="Напишіть нотатку після дзвінка пацієнту..."
                  className="mt-3 w-full resize-none rounded-2xl border border-[#e4e7ec] bg-[#fafbfc] p-3 text-xs leading-relaxed text-[#0b0c0f] placeholder:text-[#9aa0a8] outline-none focus:border-[#0b63f6] focus:bg-white"
                />
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    disabled={
                      savingId === selectedLead.id ||
                      (noteDrafts[selectedLead.id] ?? selectedLead.notes ?? "") ===
                        (selectedLead.notes ?? "")
                    }
                    onClick={() =>
                      updateLead(selectedLead.id, {
                        notes: noteDrafts[selectedLead.id] ?? selectedLead.notes ?? "",
                      })
                    }
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0b63f6] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0646d4] disabled:opacity-45"
                  >
                    {savingId === selectedLead.id ? "Збереження..." : "Зберегти нотатку"}
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      ) : null}

      {/* Confirm Lead to Calendar Modal */}
      {confirmOpen && selectedLead ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#05163f]/45 p-4 backdrop-blur-[2px]">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl animate-[popIn_200ms_cubic-bezier(0.22,1,0.36,1)]">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#0b0c0f]">
                Підтвердити та додати в календар
              </h2>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-[#6b7280] hover:bg-[#f5f6f8]"
                aria-label="Закрити"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-[#6b7280]">
              {selectedLead.fullName} · {formatDisplayPhone(selectedLead.phone)}
            </p>

            <form onSubmit={handleConfirmToCalendar} className="mt-4 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">Послуга</label>
                  <select
                    value={confirmServiceId}
                    onChange={(e) => setConfirmServiceId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-[#0b63f6]"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">
                    Вартість (грн)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={confirmPrice}
                    onChange={(e) => setConfirmPrice(e.target.value)}
                    placeholder="650"
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-[#0b63f6]"
                  />
                </div>
              </div>
              {confirmService ? (
                <p className="-mt-2 text-[11px] text-[#6b7280]">
                  Тривалість: <strong className="text-[#0b0c0f]">{confirmDuration} хв</strong>
                  {confirmAutoPrice === 0 ? " · Введіть вартість вручну для обліку доходу" : ""}
                </p>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">Дата</label>
                  <input
                    type="date"
                    required
                    value={confirmDate}
                    onChange={(e) => setConfirmDate(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-[#0b63f6]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">Лікар</label>
                  <select
                    value={confirmDoctorId}
                    onChange={(e) => setConfirmDoctorId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-[#0b63f6]"
                  >
                    <option value="">Не обрано</option>
                    {confirmFilteredDoctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.fullName} ({d.specialtyBadge})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0b0c0f]">
                  Доступні години ({confirmDuration} хв)
                </label>
                {loadingConfirmSlots ? (
                  <p className="text-xs text-[#6b7280]">Перевіряємо вільний час...</p>
                ) : confirmSlots.length === 0 ? (
                  <p className="rounded-xl bg-[#fafbfc] px-3 py-2 text-xs text-[#6b7280]">
                    Неділя — вихідний день. Оберіть іншу дату.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {confirmSlots.map((slot) => {
                      const active = confirmTime === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setConfirmTime(slot.time)}
                          className={cn(
                            "rounded-full border px-3 py-1.5 text-xs font-medium tabular-nums transition-colors",
                            !slot.available
                              ? "cursor-not-allowed border-[#f0f2f5] bg-[#fafbfc] text-[#c4cad4] line-through"
                              : active
                                ? "cursor-pointer border-[#0b63f6] bg-[#0b63f6] text-white"
                                : "cursor-pointer border-[#e4e7ec] bg-white text-[#0b0c0f] hover:border-[#0b63f6]/50"
                          )}
                        >
                          {slot.time}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <PillButton
                  variant="outline"
                  size="md"
                  dot={false}
                  onClick={() => setConfirmOpen(false)}
                >
                  Скасувати
                </PillButton>
                <PillButton
                  type="submit"
                  variant="primary"
                  size="md"
                  dot={false}
                  disabled={confirmingToCal || !confirmTime}
                >
                  {confirmingToCal ? "Додаємо..." : "Підтвердити запис"}
                </PillButton>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Auto-Reply Settings Modal */}
      {autoReplyOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05163f]/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-2xl animate-[popIn_200ms_cubic-bezier(0.22,1,0.36,1)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0b0c0f]">Налаштування автовідповіді</h2>
                <p className="text-xs text-[#6b7280]">
                  Автоматична відповідь одразу після звернення.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAutoReplyOpen(false)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#e4e7ec] text-[#6b7280] hover:text-[#0b0c0f]"
                aria-label="Закрити"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAutoReply} className="mt-5 space-y-4">
              <label className="flex items-center justify-between gap-3 rounded-2xl border border-[#e4e7ec] bg-[#fafbfc] px-4 py-3 text-sm font-medium text-[#0b0c0f]">
                <span>Увімкнути автовідповідь</span>
                <input
                  type="checkbox"
                  checked={autoReply.enabled}
                  onChange={(e) =>
                    setAutoReply((prev) => ({ ...prev, enabled: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#0b63f6]"
                />
              </label>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">
                  Тема листа
                </label>
                <input
                  type="text"
                  value={autoReply.subject}
                  onChange={(e) =>
                    setAutoReply((prev) => ({ ...prev, subject: e.target.value }))
                  }
                  className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-[#0b63f6]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">
                  Текст автовідповіді
                </label>
                <textarea
                  rows={4}
                  required
                  value={autoReply.message}
                  onChange={(e) =>
                    setAutoReply((prev) => ({ ...prev, message: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#e4e7ec] p-3 text-sm outline-none focus:border-[#0b63f6]"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#475467]">
                <input
                  type="checkbox"
                  checked={autoReply.sendEmail}
                  onChange={(e) =>
                    setAutoReply((prev) => ({ ...prev, sendEmail: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#0b63f6]"
                />
                <span>Надсилати на Email пацієнта, якщо вказано</span>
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

      {/* Manual Create Lead Modal */}
      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05163f]/45 p-4 backdrop-blur-[2px]">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl animate-[popIn_200ms_cubic-bezier(0.22,1,0.36,1)]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#0b0c0f]">
                Нова заявка (телефон / рецепція)
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-[#6b7280] hover:bg-[#f5f6f8]"
                aria-label="Закрити"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateManualLead} className="mt-4 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">
                    Ім&apos;я та прізвище
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ірина Петренко"
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-[#0b63f6]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">Телефон</label>
                  <input
                    type="tel"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+380671234567"
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-[#0b63f6]"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">Послуга</label>
                  <select
                    value={newServiceId}
                    onChange={(e) => setNewServiceId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-[#0b63f6]"
                  >
                    <option value="">Не обрано</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">Лікар</label>
                  <select
                    value={newDoctorId}
                    onChange={(e) => setNewDoctorId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] bg-white px-3 text-sm outline-none focus:border-[#0b63f6]"
                  >
                    <option value="">Не обрано</option>
                    {confirmFilteredDoctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.fullName} ({d.specialtyBadge})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">
                    Ел. пошта
                  </label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-[#0b63f6]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">
                    Бажана дата
                  </label>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4e7ec] px-3 text-sm outline-none focus:border-[#0b63f6]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0b0c0f]">Коментар</label>
                <textarea
                  rows={2}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  className="w-full rounded-xl border border-[#e4e7ec] p-3 text-sm outline-none focus:border-[#0b63f6]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <PillButton
                  variant="outline"
                  size="md"
                  dot={false}
                  onClick={() => setCreateOpen(false)}
                >
                  Скасувати
                </PillButton>
                <PillButton
                  type="submit"
                  variant="primary"
                  size="md"
                  dot={false}
                  disabled={creating}
                >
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
