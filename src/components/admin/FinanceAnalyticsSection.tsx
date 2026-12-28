"use client";

import {
  CalendarCheck2,
  Check,
  ChevronLeft,
  ChevronRight,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { CalendarAppointment, ExpenseCategory, MonthlyExpense } from "@/lib/types";
import { cn } from "@/lib/utils";

const EXPENSE_CATEGORIES: Record<ExpenseCategory, string> = {
  materials: "Матеріали",
  rent: "Оренда",
  utilities: "Комунальні",
  salary: "Зарплата",
  marketing: "Реклама",
  other: "Інше",
};

function formatUah(amount: number): string {
  return `${new Intl.NumberFormat("uk-UA").format(Math.round(amount))} грн`;
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  const text = new Intl.DateTimeFormat("uk-UA", {
    month: "long",
    year: "numeric",
  }).format(d);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function FinanceAnalyticsSection({
  initialMonth,
  initialAppointments,
  initialExpenses,
}: {
  initialMonth: string;
  initialAppointments: CalendarAppointment[];
  initialExpenses: MonthlyExpense[];
}) {
  const [month, setMonth] = useState(initialMonth);
  const [appointments, setAppointments] = useState<CalendarAppointment[]>(initialAppointments);
  const [expenses, setExpenses] = useState<MonthlyExpense[]>(initialExpenses);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState<ExpenseCategory>("materials");
  const [expAmount, setExpAmount] = useState("");
  const [expDate, setExpDate] = useState(`${initialMonth}-01`);
  const [savingExp, setSavingExp] = useState(false);

  useEffect(() => {
    void loadMonth(month);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const loadMonth = async (targetMonth: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/calendar?month=${encodeURIComponent(targetMonth)}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        appointments: CalendarAppointment[];
        expenses: MonthlyExpense[];
      };
      setAppointments(data.appointments);
      setExpenses(data.expenses);
    } finally {
      setLoading(false);
    }
  };

  const handleMonthChange = (delta: number) => {
    const next = shiftMonth(month, delta);
    setMonth(next);
    setExpDate(`${next}-01`);
    loadMonth(next);
  };

  const summary = useMemo(() => {
    let completedRevenue = 0;
    let scheduledRevenue = 0;
    let completedCount = 0;
    let scheduledCount = 0;

    for (const a of appointments) {
      if (a.status === "completed") {
        completedRevenue += a.priceUah;
        completedCount += 1;
      } else if (a.status === "scheduled") {
        scheduledRevenue += a.priceUah;
        scheduledCount += 1;
      }
    }
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amountUah, 0);
    return {
      completedRevenue,
      scheduledRevenue,
      completedCount,
      scheduledCount,
      totalExpenses,
      netProfit: completedRevenue - totalExpenses,
    };
  }, [appointments, expenses]);

  const serviceBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { name: string; count: number; unitPrice: number; totalRevenue: number }
    >();
    for (const a of appointments) {
      if (a.status === "cancelled") continue;
      const key = a.serviceName;
      const existing = map.get(key) ?? {
        name: a.serviceName,
        count: 0,
        unitPrice: a.priceUah,
        totalRevenue: 0,
      };
      existing.count += 1;
      existing.totalRevenue += a.priceUah;
      if (a.priceUah > 0) existing.unitPrice = a.priceUah;
      map.set(key, existing);
    }
    return [...map.values()].sort((a, b) => b.totalRevenue - a.totalRevenue || b.count - a.count);
  }, [appointments]);

  const handleAddExpense = async (e: FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim() || !Number(expAmount)) return;
    setSavingExp(true);
    try {
      const res = await fetch("/api/admin/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: expTitle.trim(),
          category: expCategory,
          amountUah: Number(expAmount),
          date: expDate,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        expense?: MonthlyExpense;
        error?: string;
      } | null;
      if (!res.ok || !data?.expense) {
        setToast(data?.error || "Не вдалося додати витрату.");
        return;
      }
      if (data.expense.month === month) {
        setExpenses((prev) => [data.expense!, ...prev]);
      }
      setExpTitle("");
      setExpAmount("");
      setToast("Витрату додано.");
    } finally {
      setSavingExp(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    const res = await fetch(`/api/admin/expenses/${id}`, { method: "DELETE" });
    if (!res.ok) return;
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    setToast("Витрату видалено.");
  };

  return (
    <section className="mt-8 space-y-5 border-t border-[#e4e7ec] pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#0b0c0f]">
            Дохід, продані послуги та витрати
          </h2>
          <p className="text-xs text-[#6b7280]">
            Дані підтягуються автоматично із записів у календарі
          </p>
        </div>

        <div className="flex items-center gap-2">
          {toast ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f8f0] px-2.5 py-1 text-xs font-medium text-[#067647]">
              <Check className="h-3.5 w-3.5" />
              {toast}
            </span>
          ) : null}

          <div className="inline-flex items-center gap-1 rounded-full border border-[#e4e7ec] bg-white p-1">
            <button
              type="button"
              onClick={() => handleMonthChange(-1)}
              aria-label="Попередній місяць"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#475467] hover:bg-[#f5f6f8]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[130px] text-center text-xs font-semibold text-[#0b0c0f]">
              {formatMonthLabel(month)}
            </span>
            <button
              type="button"
              onClick={() => handleMonthChange(1)}
              aria-label="Наступний місяць"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#475467] hover:bg-[#f5f6f8]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div
        className={cn(
          "grid gap-3 transition-opacity sm:grid-cols-2 lg:grid-cols-4",
          loading && "opacity-60"
        )}
      >
        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b7280]">Дохід (факт)</span>
            <TrendingUp className="h-4 w-4 text-[#12b76a]" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-[#0b0c0f] tabular-nums">
            {formatUah(summary.completedRevenue)}
          </p>
          <p className="mt-1 text-[11px] text-[#6b7280]">
            Завершених візитів: {summary.completedCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b7280]">Очікується (прогноз)</span>
            <CalendarCheck2 className="h-4 w-4 text-[#0b63f6]" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-[#0b63f6] tabular-nums">
            {formatUah(summary.scheduledRevenue)}
          </p>
          <p className="mt-1 text-[11px] text-[#6b7280]">
            Запланованих записів: {summary.scheduledCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b7280]">Витрати</span>
            <TrendingDown className="h-4 w-4 text-[#f24a58]" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-[#0b0c0f] tabular-nums">
            {formatUah(summary.totalExpenses)}
          </p>
          <p className="mt-1 text-[11px] text-[#6b7280]">Позицій: {expenses.length}</p>
        </div>

        <div className="rounded-2xl border border-[#e4e7ec] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b7280]">Чистий прибуток</span>
            <Wallet className="h-4 w-4 text-[#0b0c0f]" />
          </div>
          <p
            className={cn(
              "mt-2 text-2xl font-semibold tracking-tight tabular-nums",
              summary.netProfit >= 0 ? "text-[#067647]" : "text-[#f24a58]"
            )}
          >
            {formatUah(summary.netProfit)}
          </p>
          <p className="mt-1 text-[11px] text-[#6b7280]">Дохід (факт) − витрати</p>
        </div>
      </div>

      {/* Sold Services Breakdown */}
      <div className="overflow-hidden rounded-2xl border border-[#e4e7ec] bg-white">
        <div className="flex items-center justify-between border-b border-[#eef0f3] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[#0b0c0f]">
            Послуги за {formatMonthLabel(month)}
          </h3>
          <span className="text-xs font-medium text-[#6b7280]">
            Усього записів: {summary.completedCount + summary.scheduledCount}
          </span>
        </div>

        {serviceBreakdown.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-[#6b7280]">
            За цей місяць ще немає записів у календарі.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#eef0f3] bg-[#fafbfc] font-medium text-[#6b7280]">
                  <th className="px-5 py-2.5 font-medium">Послуга</th>
                  <th className="px-4 py-2.5 font-medium">Ціна</th>
                  <th className="px-4 py-2.5 font-medium">Кількість</th>
                  <th className="px-5 py-2.5 text-right font-medium">Сума до витрат</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2f4f7]">
                {serviceBreakdown.map((item) => (
                  <tr key={item.name}>
                    <td className="px-5 py-3 font-medium text-[#0b0c0f]">{item.name}</td>
                    <td className="px-4 py-3 text-[#475467] tabular-nums">
                      {item.unitPrice > 0 ? formatUah(item.unitPrice) : "—"}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <span className="rounded-full bg-[#f5f6f8] px-2 py-0.5 font-semibold text-[#0b0c0f]">
                        {item.count}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-[#0b0c0f] tabular-nums">
                      {formatUah(item.totalRevenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Monthly Expenses */}
      <div className="rounded-2xl border border-[#e4e7ec] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#0b0c0f]">
              Витрати за {formatMonthLabel(month)}
            </h3>
            <p className="text-xs text-[#6b7280]">
              Віднімаються від фактичного доходу для розрахунку чистого прибутку
            </p>
          </div>
          <span className="rounded-full bg-[#f5f6f8] px-3 py-1 text-xs font-semibold text-[#0b0c0f] tabular-nums">
            Разом: {formatUah(summary.totalExpenses)}
          </span>
        </div>

        <form onSubmit={handleAddExpense} className="mt-4 grid gap-2.5 sm:grid-cols-12">
          <input
            type="text"
            required
            value={expTitle}
            onChange={(e) => setExpTitle(e.target.value)}
            placeholder="Назва витрати (напр. розхідники УЗД)"
            className="h-9 rounded-xl border border-[#e4e7ec] bg-[#fafbfc] px-3 text-xs outline-none focus:border-[#0b63f6] focus:bg-white sm:col-span-4"
          />
          <select
            value={expCategory}
            onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
            aria-label="Категорія витрати"
            className="h-9 rounded-xl border border-[#e4e7ec] bg-white px-2.5 text-xs outline-none focus:border-[#0b63f6] sm:col-span-2"
          >
            {(Object.keys(EXPENSE_CATEGORIES) as ExpenseCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {EXPENSE_CATEGORIES[cat]}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            required
            value={expAmount}
            onChange={(e) => setExpAmount(e.target.value)}
            placeholder="Сума, грн"
            className="h-9 rounded-xl border border-[#e4e7ec] bg-[#fafbfc] px-3 text-xs outline-none focus:border-[#0b63f6] focus:bg-white sm:col-span-2"
          />
          <input
            type="date"
            required
            value={expDate}
            onChange={(e) => setExpDate(e.target.value)}
            className="h-9 rounded-xl border border-[#e4e7ec] bg-white px-2.5 text-xs outline-none focus:border-[#0b63f6] sm:col-span-2"
          />
          <button
            type="submit"
            disabled={savingExp}
            className="h-9 cursor-pointer rounded-xl bg-[#0b0c0f] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0b63f6] disabled:opacity-50 sm:col-span-2"
          >
            {savingExp ? "Додаємо..." : "+ Додати"}
          </button>
        </form>

        {expenses.length > 0 ? (
          <div className="mt-4 divide-y divide-[#f2f4f7] overflow-hidden rounded-xl border border-[#eef0f3]">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#0b0c0f]">{exp.title}</p>
                  <p className="text-[11px] text-[#6b7280]">
                    {EXPENSE_CATEGORIES[exp.category]} · {exp.date}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-semibold text-[#f24a58] tabular-nums">
                    −{formatUah(exp.amountUah)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteExpense(exp.id)}
                    aria-label="Видалити витрату"
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#9aa0a8] hover:bg-[#fef2f2] hover:text-[#f24a58]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
