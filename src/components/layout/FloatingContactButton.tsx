"use client";

import { ArrowRight, Clock, MessageCircle, RotateCcw, X } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { CLINIC_INFO } from "@/lib/clinic-seed-data";
import { validatePhoneInput } from "@/lib/form-validation";
import type { LeadMessage } from "@/lib/types";

type ChatMessage = {
  id: string;
  sender: "clinic" | "user";
  text: string;
  time: string;
};

type ChatStep = "question" | "phone" | "name" | "service" | "done";

const STORAGE_KEY = "venom_quick_chat_state_v5";

function formatTime(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  return new Intl.DateTimeFormat("uk-UA", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function FloatingContactButton({ locale = "uk" }: { locale?: "en" | "uk" }) {
  const isUk = locale === "uk";

  const welcomeMessage: ChatMessage = {
    id: "welcome",
    sender: "clinic",
    text: isUk
      ? "Вітаємо! Напишіть ваше запитання або коментар — адміністратор відповість найближчим часом."
      : "Hello! Write your question or comment below and our team will reply shortly.",
    time: "",
  };

  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [leadId, setLeadId] = useState<string | null>(null);
  const [step, setStep] = useState<ChatStep>("question");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);

  const titleId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogPanelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 360);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          leadId?: string | null;
          step?: ChatStep;
          messages?: ChatMessage[];
        };
        if (parsed.leadId) setLeadId(parsed.leadId);
        if (parsed.step) setStep(parsed.step);
        if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
          setMessages(parsed.messages);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ leadId, step, messages }));
    } catch {
      // Ignore storage errors
    }
  }, [leadId, step, messages]);

  // Poll for admin replies when chat is open and onboarding flow is done
  useEffect(() => {
    if (!open || !leadId || step !== "done") return;
    let active = true;

    const syncMessages = async () => {
      try {
        const res = await fetch(`/api/leads/chat?leadId=${encodeURIComponent(leadId)}`);
        if (!res.ok || !active) return;
        const data = (await res.json()) as { messages?: LeadMessage[] };
        if (Array.isArray(data.messages) && data.messages.length > 0) {
          const synced: ChatMessage[] = [
            welcomeMessage,
            ...data.messages.map((m) => ({
              id: m.id,
              sender: (m.sender === "patient" ? "user" : "clinic") as "clinic" | "user",
              text: m.body,
              time: formatTime(m.createdAt),
            })),
          ];
          setMessages(synced);
        }
      } catch {
        // Ignore network errors during background poll
      }
    };

    const timer = window.setInterval(syncMessages, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, leadId, step, isUk]);

  useEffect(() => {
    if (!open) return;

    const isDesktopPointer =
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: fine)").matches &&
      window.innerWidth >= 768;

    if (isDesktopPointer) {
      inputRef.current?.focus();
    } else {
      dialogPanelRef.current?.focus();
    }
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  const handleClose = () => {
    setOpen(false);
    setError(null);
    triggerRef.current?.focus();
  };

  const handleResetChat = () => {
    setLeadId(null);
    setStep("question");
    setMessages([welcomeMessage]);
    setDraft("");
    setError(null);
  };

  const pushClinicReply = (text: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: "clinic",
        text,
        time: formatTime(),
      },
    ]);
  };

  const handleSkipStep = () => {
    setError(null);
    if (step === "name") {
      setStep("service");
      pushClinicReply(
        isUk
          ? "Добре. Яка саме послуга вас цікавить? Можете написати текстом або пропустити."
          : "No problem. Which service are you interested in? Write it or skip."
      );
    } else if (step === "service") {
      setStep("done");
      pushClinicReply(
        isUk
          ? "Дякуємо! Усе передано адміністратору — ми зв'яжемося з вами найближчим часом."
          : "Thank you! Your request has been sent — our team will contact you shortly."
      );
    }
    inputRef.current?.focus();
  };

  const sendMessage = async () => {
    const text = draft.trim();
    if (!text || sending) return;

    setError(null);

    // Step 2: Validate phone number before sending
    if (step === "phone") {
      const phoneError = validatePhoneInput(text, locale);
      if (phoneError) {
        setError(phoneError);
        return;
      }
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text,
      time: formatTime(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setDraft("");
    setSending(true);

    try {
      if (step === "question" || !leadId) {
        const response = await fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            source: "floating_drawer",
          }),
        });

        const data = (await response.json().catch(() => null)) as {
          id?: string;
          error?: string;
        } | null;

        if (!response.ok || !data?.id) {
          throw new Error(
            data?.error ||
              (isUk
                ? "Не вдалося надіслати повідомлення. Спробуйте ще раз."
                : "Could not send message. Please try again.")
          );
        }

        setLeadId(data.id);
        setStep("phone");
        pushClinicReply(
          isUk
            ? "Добре! Надішліть, будь ласка, ваш номер телефону, щоб ми могли з вами зв'язатися."
            : "Great! Please share your phone number so we can reach you."
        );
      } else if (step === "phone") {
        const response = await fetch("/api/leads/chat", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadId, contact: text }),
        });
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        if (!response.ok) {
          throw new Error(data?.error || "Не вдалося зберегти номер телефону.");
        }

        setStep("name");
        pushClinicReply(
          isUk
            ? "Дякуємо! За бажанням напишіть ваше ім'я та прізвище (або пропустіть)."
            : "Thank you! Optionally share your full name (or skip)."
        );
      } else if (step === "name") {
        await fetch("/api/leads/chat", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadId, fullName: text }),
        });

        setStep("service");
        pushClinicReply(
          isUk
            ? "Приємно познайомитися! Яка послуга вас цікавить? Напишіть текстом (або пропустіть)."
            : "Nice to meet you! Which service interests you? Write it (or skip)."
        );
      } else if (step === "service") {
        await fetch("/api/leads/chat", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadId, subject: text }),
        });

        setStep("done");
        pushClinicReply(
          isUk
            ? "Дякуємо! Усе передано адміністратору — ми зв'яжемося з вами найближчим часом. Якщо є ще запитання — пишіть."
            : "Thank you! Everything has been sent to our team — we will reach out soon."
        );
      } else {
        const response = await fetch("/api/leads/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadId, message: text }),
        });
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        if (!response.ok) {
          throw new Error(data?.error || "Не вдалося надіслати повідомлення.");
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isUk
            ? "Не вдалося надіслати повідомлення."
            : "Could not send message."
      );
    } finally {
      setSending(false);
      const isDesktopPointer =
        typeof window !== "undefined" &&
        window.matchMedia("(pointer: fine)").matches &&
        window.innerWidth >= 768;
      if (isDesktopPointer) {
        inputRef.current?.focus();
      }
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage();
  };

  const handleTextareaKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  };

  const placeholder =
    step === "phone"
      ? "+380 67 000 00 00"
      : step === "name"
        ? isUk
          ? "Ваше ім'я та прізвище..."
          : "Your full name..."
        : step === "service"
          ? isUk
            ? "Наприклад: УЗД судин, ЕКГ..."
            : "e.g. Vascular ultrasound, ECG..."
          : isUk
            ? "Напишіть повідомлення..."
            : "Write a message...";

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className={`group fixed bottom-4 right-4 z-40 inline-flex h-13 w-13 cursor-pointer items-center justify-center rounded-full bg-brand text-white shadow-[0_14px_32px_-6px_rgba(11,99,246,0.48)] transition-[opacity,transform,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-brand-hover active:scale-95 sm:bottom-6 sm:right-6 sm:h-11 sm:w-auto sm:gap-2 sm:bg-ink sm:px-4.5 sm:text-[0.8125rem] sm:font-medium sm:shadow-[0_10px_24px_-8px_rgba(5,22,63,0.3)] sm:hover:bg-brand ${
          scrolled || open
            ? "translate-y-0 scale-100 opacity-100 pointer-events-auto"
            : "translate-y-5 scale-95 opacity-0 pointer-events-none"
        }`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={isUk ? "Відкрити швидкий зв'язок" : "Open quick chat"}
      >
        <MessageCircle
          className="h-5 w-5 shrink-0 transition-transform duration-300 group-hover:scale-105 sm:h-4 sm:w-4"
          aria-hidden="true"
        />
        <span className="hidden sm:inline">{isUk ? "Швидкий зв'язок" : "Quick Chat"}</span>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <button
            type="button"
            aria-label={isUk ? "Закрити чат" : "Close chat"}
            onClick={handleClose}
            className="absolute inset-0 bg-brand-navy/35 backdrop-blur-xs transition-opacity animate-[fadeIn_200ms_ease-out]"
          />

          <div
            ref={dialogPanelRef}
            tabIndex={-1}
            className="relative z-10 flex h-[82dvh] max-h-[600px] w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl outline-none animate-[popIn_280ms_cubic-bezier(0.16,1,0.3,1)] sm:w-[400px] sm:rounded-[28px]"
          >
            {/* Mobile sheet handle */}
            <div className="flex justify-center bg-white pt-2 sm:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-border-subtle" />
            </div>

            {/* Chat Header */}
            <div className="flex items-center justify-between gap-3 border-b border-border-subtle/70 bg-white px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id={titleId} className="text-base font-semibold tracking-[-0.01em] text-ink">
                    {isUk ? "Швидкий зв'язок" : `Chat · ${CLINIC_INFO.shortName}`}
                  </h2>
                  <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                    <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                    <span>{isUk ? "Напишіть нам повідомлення" : "Send us a message"}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {leadId ? (
                  <button
                    type="button"
                    onClick={handleResetChat}
                    title={isUk ? "Новий чат" : "New chat"}
                    aria-label={isUk ? "Новий чат" : "New chat"}
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#f4f5f7] text-ink-secondary transition-colors hover:bg-[#e8edf5] hover:text-ink"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={handleClose}
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#f4f5f7] text-ink-secondary transition-colors hover:bg-[#e8edf5] hover:text-ink"
                  aria-label={isUk ? "Закрити" : "Close"}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto bg-[#f6f8fb] px-4 py-4">
              {messages.map((msg, index) => {
                const isUser = msg.sender === "user";
                const isLastClinicPrompt =
                  !isUser &&
                  index === messages.length - 1 &&
                  !sending &&
                  (step === "name" || step === "service");

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col animate-[chatMsgIn_280ms_cubic-bezier(0.22,1,0.36,1)] ${
                      isUser ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-xs ${
                        isUser
                          ? "rounded-br-sm bg-brand text-white"
                          : "rounded-bl-sm border border-border-subtle/70 bg-white text-ink"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    </div>
                    {isLastClinicPrompt ? (
                      <button
                        type="button"
                        onClick={handleSkipStep}
                        className="mt-1.5 inline-flex cursor-pointer items-center rounded-full border border-border-subtle bg-white px-3 py-1 text-xs font-medium text-ink-secondary shadow-xs transition-colors hover:border-brand/40 hover:bg-brand-soft/50 hover:text-brand"
                      >
                        {isUk ? "Пропустити" : "Skip"}
                      </button>
                    ) : null}
                    {msg.time ? (
                      <span className="mt-1 px-1 text-[10px] text-ink-muted">{msg.time}</span>
                    ) : null}
                  </div>
                );
              })}

              {sending ? (
                <div className="flex items-start animate-[chatMsgIn_240ms_cubic-bezier(0.22,1,0.36,1)]">
                  <div className="rounded-2xl rounded-bl-sm border border-border-subtle/70 bg-white px-4 py-2.5 text-xs text-ink-muted shadow-xs">
                    {isUk ? "Надсилаємо..." : "Sending..."}
                  </div>
                </div>
              ) : null}

              <div ref={listEndRef} />
            </div>

            {/* Error Banner */}
            {error ? (
              <p
                className="border-t border-danger/20 bg-danger/10 px-4 py-2 text-xs font-medium text-danger"
                role="alert"
              >
                {error}
              </p>
            ) : null}

            {/* Chat Input Bar */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-border-subtle/70 bg-white px-3.5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
            >
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  rows={1}
                  inputMode={step === "phone" ? "tel" : "text"}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (error) setError(null);
                  }}
                  onKeyDown={handleTextareaKeyDown}
                  placeholder={placeholder}
                  aria-label={isUk ? "Повідомлення" : "Message"}
                  className="max-h-28 min-h-[44px] flex-1 resize-none rounded-2xl border border-border-subtle/60 bg-[#f4f5f7] px-4 py-2.5 text-base text-ink placeholder:text-ink-placeholder focus:border-brand focus:bg-white focus:outline-none sm:min-h-[42px] sm:text-sm"
                />
                <button
                  type="submit"
                  disabled={sending || draft.trim().length < 2}
                  aria-label={isUk ? "Надіслати повідомлення" : "Send message"}
                  className="group inline-flex h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-brand text-white shadow-sm transition-[background-color,transform] duration-200 hover:bg-brand-hover active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span className="relative flex h-4 w-4 items-center justify-center overflow-hidden">
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[150%]"
                      aria-hidden="true"
                    />
                    <ArrowRight
                      className="absolute h-4 w-4 -translate-x-[150%] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0"
                      aria-hidden="true"
                    />
                  </span>
                </button>
              </div>

              <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-ink-muted">
                <Clock className="h-3 w-3" aria-hidden="true" />
                <span>
                  {isUk
                    ? "Пн–Пт 09:00–17:30 · Сб 09:00–14:00"
                    : "Mon–Fri 09:00–17:30 · Sat 09:00–14:00"}
                </span>
              </p>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
