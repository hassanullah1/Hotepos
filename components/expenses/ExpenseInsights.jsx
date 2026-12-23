"use client";
// components/expenses/ExpenseInsights.jsx

import { useEffect, useState } from "react";
import { Calendar, BarChart3 } from "lucide-react";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { useAdminPreferences } from "@/providers/AdminPreferencesProvider";

const EN = {
  today: "Today",
  week: "This week",
  month: "This month",
  year: "This year",
  all: "All time",
  from: "From",
  to: "To",
  total: "Total",
  count: "Expenses",
  average: "Average",
  pending: "Waiting approval",
  byCategory: "By category",
  byBranch: "By branch",
  trend: "Spending over time",
  empty: "No spending in these dates",
  details: "Details",
  custom: "Choose dates",
  hide: "Hide details",
  failed: "Could not load the summary",
};

const PS = {
  today: "نن",
  week: "دا اونۍ",
  month: "دا میاشت",
  year: "سږکال",
  all: "ټول وخت",
  custom: "نېټې وټاکئ",
  from: "له",
  to: "تر",
  total: "ټولټال",
  count: "لګښتونه",
  average: "اوسط",
  pending: "د تایید په تمه",
  byCategory: "د کټګورۍ له مخې",
  byBranch: "د څانګې له مخې",
  trend: "د وخت په اوږدو کې لګښت",
  empty: "په دې نېټو کې لګښت نشته",
  details: "جزئیات",
  hide: "جزئیات پټ کړئ",
  failed: "لنډیز پورته نه شو",
};

const FA = {
  today: "امروز",
  week: "این هفته",
  month: "این ماه",
  year: "امسال",
  all: "همه وقت",
  custom: "انتخاب تاریخ",
  from: "از",
  to: "تا",
  total: "مجموع",
  count: "مصارف",
  average: "اوسط",
  pending: "در انتظار تأیید",
  byCategory: "بر اساس کتگوری",
  byBranch: "بر اساس شعبه",
  trend: "مصارف در طول زمان",
  empty: "در این تاریخ‌ها مصرفی نیست",
  details: "جزئیات",
  hide: "پنهان کردن جزئیات",
  failed: "خلاصه بارگذاری نشد",
};

// Picks the language from the words your page is really showing, so codes don't matter
const textFor = (words) => {
  const sample = JSON.stringify(words || {});
  if (!/[\u0600-\u06FF]/.test(sample)) return EN;
  return /[ټډړږښځڅڼ]/.test(sample) ? PS : FA;
};

export const localDay = () => {
  const d = new Date();
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const money = (n) =>
  Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
const box =
  "rounded-2xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-teal-950/40";
const muted = "text-xs text-teal-700/70 dark:text-teal-300/70";
const strong =
  "font-semibold text-teal-950 dark:text-white tabular-nums break-words";

function Bars({ title, rows }) {
  const max = Math.max(...rows.map((r) => r.amount), 1);
  return (
    <div className={`${box} p-4 min-w-0`}>
      <h3 className="text-sm font-semibold mb-3 text-teal-950 dark:text-white">
        {title}
      </h3>
      <ul className="space-y-2.5 max-h-56 overflow-y-auto">
        {rows.map((r, i) => (
          <li key={i}>
            <div className="flex justify-between gap-3 text-sm text-teal-900 dark:text-teal-100">
              <span className="truncate">{r.name}</span>
              <span className="tabular-nums">{money(r.amount)}</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-teal-100 dark:bg-teal-900">
              <div
                className="h-full rounded-full bg-teal-600"
                style={{ width: `${(r.amount / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ExpenseInsights({
  filters,
  from,
  to,
  onRange,
  version,
  ready,
  labels,
}) {
  const { t } = useAdminPreferences();
  const L = { ...textFor(t.expenses), ...labels };
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const query = new URLSearchParams(
    Object.entries({ ...filters, from, to, today: localDay() }).filter(
      ([, v]) => v,
    ),
  ).toString();

  useEffect(() => {
    if (!ready) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await fetchWithAuth(`/api/expenses/summary?${query}`);
        if (!res.ok) throw new Error();
        const json = await res.json();
        if (active) {
          setData(json);
          setFailed(false);
        }
      } catch {
        if (active) {
          setData(null);
          setFailed(true);
        }
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, version, ready]);

  if (failed) return <p className="mb-4 text-sm text-red-600">{L.failed}</p>;
  if (!data) return <div className={`${box} h-9 mb-3 animate-pulse`} />;

  const control =
    "rounded-full border border-teal-200 dark:border-teal-800 bg-white dark:bg-teal-950 text-sm text-teal-900 dark:text-teal-100 focus:outline-none focus:ring-2 focus:ring-teal-400";
  const keys = ["today", "week", "month", "year"];
  const match = keys.find(
    (k) => data.cards[k].from === from && data.cards[k].to === to,
  );
  const period = custom ? "custom" : match || (from || to ? "custom" : "all");

  function choose(value) {
    setCustom(value === "custom");
    if (value === "all") onRange("", "");
    else if (value !== "custom")
      onRange(data.cards[value].from, data.cards[value].to);
  }

  return (
    <section className="mb-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-teal-50 dark:bg-teal-900/30 px-4 py-3">
        <div className="min-w-0">
          <p className={muted}>
            {period === "custom" ? L.total : L[period]}, {data.range.count}{" "}
            {L.count.toLowerCase()}
          </p>
          <p className="text-2xl font-semibold tabular-nums break-words text-teal-950 dark:text-white">
            {money(data.range.total)}
          </p>
          {data.range.pendingCount > 0 && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              {L.pending}: {money(data.range.pendingTotal)} (
              {data.range.pendingCount})
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 ms-auto">
          <div className="relative">
            <Calendar className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 h-4 w-4 text-teal-600" />
            <select
              aria-label={L.custom}
              value={period}
              onChange={(e) => choose(e.target.value)}
              className={`${control} h-9 ps-9 pe-3`}
            >
              <option value="all">{L.all}</option>
              {keys.map((k) => (
                <option key={k} value={k}>
                  {L[k]}
                </option>
              ))}
              <option value="custom">{L.custom}</option>
            </select>
          </div>
          <button
            type="button"
            aria-label={open ? L.hide : L.details}
            title={open ? L.hide : L.details}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className={`${control} h-9 w-9 flex items-center justify-center ${open ? "!bg-teal-600 !text-white" : ""}`}
          >
            <BarChart3 size={16} />
          </button>
        </div>
      </div>

      {period === "custom" && (
        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label={L.from}
            value={from}
            max={to || undefined}
            onChange={(e) => {
              setCustom(true);
              onRange(e.target.value, to);
            }}
            className={`${control} min-w-0 flex-1 sm:flex-none px-3 py-1`}
          />
          <span className={muted}>{L.to}</span>
          <input
            type="date"
            aria-label={L.to}
            value={to}
            min={from || undefined}
            onChange={(e) => {
              setCustom(true);
              onRange(from, e.target.value);
            }}
            className={`${control} min-w-0 flex-1 sm:flex-none px-3 py-1`}
          />
        </div>
      )}

      {open && (
        <>
          <p className={muted}>
            {L.average}: {money(data.range.average)}
          </p>
          {data.trend.length === 0 ? (
            <p className={muted}>{L.empty}</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-2">
              <Bars title={L.byCategory} rows={data.byCategory} />
              {data.byBranch.length > 1 && (
                <Bars title={L.byBranch} rows={data.byBranch} />
              )}
              <Bars
                title={L.trend}
                rows={data.trend.map((r) => ({
                  name: r.label,
                  amount: r.amount,
                }))}
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}
