"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  Search,
  Building2,
  ShieldCheck,
  ShieldAlert,
  Clock,
  PhoneCall,
  Loader2,
  Download,
  Copy,
  Printer,
  ChevronDown,
  X,
  Check,
  Columns3,
  Sparkles,
  BellRing,
  Layers,
  Settings2,
  Trash2,
  User,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { usePermissions } from "@/lib/usePermissions";
import { useAdminPreferences } from "@/providers/AdminPreferencesProvider";

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

const VERIFICATION_OPTIONS = ["pending", "contacted", "verified", "rejected"];
const EXPIRED_STATUSES = ["past_due", "suspended", "cancelled", "canceled"];

const VERIFICATION_LOOK: Record<
  string,
  { label: string; icon: any; cls: string }
> = {
  pending: {
    label: "Waiting",
    icon: Clock,
    cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  },
  contacted: {
    label: "Contacted",
    icon: PhoneCall,
    cls: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300",
  },
  verified: {
    label: "Verified",
    icon: ShieldCheck,
    cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  },
  rejected: {
    label: "Rejected",
    icon: ShieldAlert,
    cls: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
  },
};

const STATUS_LOOK: Record<string, string> = {
  active:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  trialing: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300",
  trial: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300",
  past_due:
    "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  suspended: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
  cancelled: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
  canceled: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
  inactive: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
};

// Soft avatar colors, picked by hotel name so each hotel keeps its color
const AVATARS = [
  "bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-200",
  "bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200",
  "bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-200",
  "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200",
  "bg-pink-100 text-pink-800 dark:bg-pink-900/50 dark:text-pink-200",
  "bg-lime-100 text-lime-800 dark:bg-lime-900/50 dark:text-lime-200",
];

const searchInput =
  "w-full rounded-full border border-gray-200 bg-white py-2.5 ps-11 pe-4 text-sm text-gray-900 shadow-sm transition focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:focus:ring-teal-900/40";

const softSelect =
  "rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 shadow-sm transition focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:focus:ring-teal-900/40";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function daysUntil(iso?: string | null): number | null {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}

function formatDate(iso?: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function initials(name?: string): string {
  const parts = (name || "?").trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p.charAt(0).toUpperCase()).join("");
}

function avatarClass(name?: string): string {
  let sum = 0;
  for (const ch of name || "") sum += ch.charCodeAt(0);
  return AVATARS[sum % AVATARS.length];
}

function csvEscape(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Friendly expiry: text, bar color, and bar fill (0–100, full = 30+ days). */
function expiryLook(days: number | null) {
  if (days === null)
    return {
      text: "No end date",
      bar: "bg-gray-300",
      textCls: "text-gray-500 dark:text-gray-400",
      fill: 0,
    };
  if (days < 0)
    return {
      text: `Ended ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`,
      bar: "bg-rose-500",
      textCls: "text-rose-700 dark:text-rose-400",
      fill: 100,
    };
  if (days === 0)
    return {
      text: "Ends today",
      bar: "bg-rose-500",
      textCls: "text-rose-700 dark:text-rose-400",
      fill: 3,
    };
  const fill = Math.max(6, Math.min(100, Math.round((days / 30) * 100)));
  if (days <= 7)
    return {
      text: `${days} day${days === 1 ? "" : "s"} left`,
      bar: "bg-amber-500",
      textCls: "text-amber-700 dark:text-amber-400",
      fill,
    };
  return {
    text: `${days} days left`,
    bar: "bg-emerald-500",
    textCls: "text-emerald-700 dark:text-emerald-400",
    fill,
  };
}

/* Columns the person can choose to see on screen and/or put in the report */
const COLUMN_DEFS: { key: string; locked?: boolean; admin?: boolean }[] = [
  { key: "name", locked: true },
  { key: "owner" },
  { key: "contact" },
  { key: "plan" },
  { key: "due" },
  { key: "branches" },
  { key: "status" },
  { key: "ends" },
  { key: "daysLeft" },
  { key: "verification", admin: true },
  { key: "online", admin: true },
];
const DEFAULT_SCREEN = [
  "name",
  "owner",
  "plan",
  "due",
  "branches",
  "status",
  "ends",
  "verification",
  "online",
];
const DEFAULT_EXPORT = COLUMN_DEFS.map((c) => c.key);
const COLUMNS_STORAGE_KEY = "hotels.columns.v1";

type Quick = "all" | "verified" | "pending" | "attention";
type SortBy = "name" | "expiry" | "due";

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function HotelsListPage() {
  const router = useRouter();
  const { t, dir } = useAdminPreferences();
  const [hotels, setHotels] = useState<any[]>([]);
  const [totalDue, setTotalDue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [ownerQ, setOwnerQ] = useState("");
  const [verificationFilter, setVerificationFilter] = useState("all");

  const [quick, setQuick] = useState<Quick>("all");
  const [sortBy, setSortBy] = useState<SortBy>("name");
  const [page, setPage] = useState(1);
  const [screenSet, setScreenSet] = useState<Set<string>>(
    new Set(DEFAULT_SCREEN),
  );
  const [exportSet, setExportSet] = useState<Set<string>>(
    new Set(DEFAULT_EXPORT),
  );
  const [colsOpen, setColsOpen] = useState(false);
  const colsRef = useRef<HTMLDivElement>(null);
  const [pageSize, setPageSize] = useState(25);
  const [reportOpen, setReportOpen] = useState(false);
  const [toast, setToast] = useState("");
  const reportRef = useRef<HTMLDivElement>(null);

  const { hasPermission, hasRole } = usePermissions();
  const isSuperAdmin = hasRole(["super_admin"]);
  const isOwner = hasRole(["hotel_owner"]);

  /* ---------- data ---------- */

  async function loadHotels() {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (ownerQ) params.set("owner", ownerQ);
      if (verificationFilter !== "all")
        params.set("verification", verificationFilter);
      const res = await fetchWithAuth(`/api/hotels?${params.toString()}`);
      if (!res.ok) {
        if (res.status === 401) return router.push("/hotel/login");
        throw new Error(t.hotels.errorLoad);
      }
      const data = await res.json();
      setHotels(data.hotels || []);
      setTotalDue(data.total_monthly_due || 0);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(loadHotels, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, ownerQ, verificationFilter]);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (reportRef.current && !reportRef.current.contains(e.target as Node))
        setReportOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 2400);
    return () => clearTimeout(id);
  }, [toast]);

  // Remember the person's column choices on this device
  useEffect(() => {
    try {
      const raw = localStorage.getItem(COLUMNS_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (Array.isArray(saved.screen)) setScreenSet(new Set(saved.screen));
      if (Array.isArray(saved.export)) setExportSet(new Set(saved.export));
    } catch {
      /* ignore broken saved data */
    }
  }, []);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (colsRef.current && !colsRef.current.contains(e.target as Node))
        setColsOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  async function handleDelete(id: string, name: string) {
    if (!confirm(t.hotels.deleteConfirm.replace("{name}", name))) return;
    setDeletingId(id);
    try {
      const res = await fetchWithAuth(`/api/hotels/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(
          data.error || t.hotels.deleteError || "Failed to delete hotel",
        );
      }
      setHotels((prev) => prev.filter((h) => h.id !== id));
    } catch (err: any) {
      alert(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  async function patchHotel(hotelId: string, body: Record<string, unknown>) {
    setUpdatingId(hotelId);
    try {
      const res = await fetchWithAuth(`/api/hotels/${hotelId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update");
      setHotels((prev) =>
        prev.map((h) => (h.id === hotelId ? { ...h, ...body } : h)),
      );
    } catch (err: any) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  /* ---------- groups ---------- */

  const sumDue = (arr: any[]) =>
    arr.reduce((s, h) => s + Number(h.monthly_due || 0), 0);

  const needsAttention = (h: any) => {
    const d = daysUntil(h.subscription_expires_at);
    return (
      EXPIRED_STATUSES.includes(h.subscription_status) || (d !== null && d <= 7)
    );
  };

  const verifiedHotels = hotels.filter(
    (h) => h.verification_status === "verified",
  );
  const pendingHotels = hotels.filter(
    (h) => (h.verification_status ?? "pending") === "pending",
  );
  const attentionHotels = hotels.filter(needsAttention);

  const tiles: {
    key: Quick;
    label: string;
    hint: string;
    icon: any;
    rows: any[];
    tint: string;
    ring: string;
  }[] = [
    {
      key: "all",
      label: "All hotels",
      hint: "Everything in one place",
      icon: Layers,
      rows: hotels,
      tint: "bg-teal-100 text-teal-700 dark:bg-teal-900/50 dark:text-teal-300",
      ring: "ring-teal-500",
    },
    {
      key: "verified",
      label: "Verified",
      hint: "Checked and ready",
      icon: ShieldCheck,
      rows: verifiedHotels,
      tint: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300",
      ring: "ring-emerald-500",
    },
    {
      key: "pending",
      label: "Waiting for check",
      hint: "Need a verification",
      icon: Clock,
      rows: pendingHotels,
      tint: "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300",
      ring: "ring-amber-500",
    },
    {
      key: "attention",
      label: "Needs attention",
      hint: "Ended or ending this week",
      icon: BellRing,
      rows: attentionHotels,
      tint: "bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300",
      ring: "ring-rose-500",
    },
  ];

  const rows = useMemo(() => {
    const base = tiles.find((x) => x.key === quick)?.rows ?? hotels;
    const copy = [...base];
    if (sortBy === "name")
      copy.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    if (sortBy === "expiry")
      copy.sort(
        (a, b) =>
          (daysUntil(a.subscription_expires_at) ?? Infinity) -
          (daysUntil(b.subscription_expires_at) ?? Infinity),
      );
    if (sortBy === "due")
      copy.sort(
        (a, b) => Number(b.monthly_due || 0) - Number(a.monthly_due || 0),
      );
    return copy;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hotels, quick, sortBy]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = rows.slice((safePage - 1) * pageSize, safePage * pageSize);
  const firstShown = rows.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const lastShown = Math.min(safePage * pageSize, rows.length);

  // Go back to page 1 whenever the list changes
  useEffect(() => {
    setPage(1);
  }, [q, ownerQ, verificationFilter, quick, sortBy, pageSize]);

  // Compact page-number window: 1 … 4 5 6 … 40
  const pageNumbers = useMemo(() => {
    const nums: (number | "gap")[] = [];
    const add = (n: number) => nums.push(n);
    for (let n = 1; n <= totalPages; n++) {
      if (n === 1 || n === totalPages || Math.abs(n - safePage) <= 1) add(n);
      else if (nums[nums.length - 1] !== "gap") nums.push("gap");
    }
    return nums;
  }, [totalPages, safePage]);

  const verifiedPct = hotels.length
    ? Math.round((verifiedHotels.length / hotels.length) * 100)
    : 0;

  const canCreate = hasPermission("hotels.create");
  const canEdit = hasPermission("hotels.edit");
  const canDelete = hasPermission("hotels.delete");
  const hasFilters =
    q || ownerQ || verificationFilter !== "all" || quick !== "all";

  /* ---------- columns: what to show and what to export ---------- */

  const LABEL: Record<string, string> = {
    name: t.hotels.columns.name || "Hotel",
    owner: t.hotels.columns.owner || "Owner",
    contact: "Contact",
    plan: t.hotels.columns.plan || "Plan",
    due: "Monthly fee",
    branches: t.hotels.columns.branches || "Branches",
    status: t.hotels.columns.status || "Subscription",
    ends: "Ends on",
    daysLeft: "Days left",
    verification: "Verification",
    online: "Online ordering",
  };

  const availableCols = COLUMN_DEFS.filter((c) => !c.admin || isSuperAdmin);
  const screenCols = availableCols.filter(
    (c) => c.locked || screenSet.has(c.key),
  );
  const exportCols = availableCols.filter(
    (c) => c.locked || exportSet.has(c.key),
  );
  const hasActions = canEdit || canDelete;
  const colCount = 1 + screenCols.length + (hasActions ? 1 : 0);

  function saveColumns(screen: Set<string>, exp: Set<string>) {
    try {
      localStorage.setItem(
        COLUMNS_STORAGE_KEY,
        JSON.stringify({ screen: [...screen], export: [...exp] }),
      );
    } catch {
      /* storage may be unavailable */
    }
  }

  function toggleColumn(kind: "screen" | "export", key: string) {
    const next = new Set(kind === "screen" ? screenSet : exportSet);
    next.has(key) ? next.delete(key) : next.add(key);
    if (kind === "screen") {
      setScreenSet(next);
      saveColumns(next, exportSet);
    } else {
      setExportSet(next);
      saveColumns(screenSet, next);
    }
  }

  function setAllColumns(kind: "screen" | "export", on: boolean) {
    const next = new Set(
      (on ? availableCols : availableCols.filter((c) => c.locked)).map(
        (c) => c.key,
      ),
    );
    if (kind === "screen") {
      setScreenSet(next);
      saveColumns(next, exportSet);
    } else {
      setExportSet(next);
      saveColumns(screenSet, next);
    }
  }

  function resetColumns() {
    setScreenSet(new Set(DEFAULT_SCREEN));
    setExportSet(new Set(DEFAULT_EXPORT));
    try {
      localStorage.removeItem(COLUMNS_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  // Value of one column for one hotel (used by the report)
  function reportValue(key: string, h: any): string | number {
    const d = daysUntil(h.subscription_expires_at);
    switch (key) {
      case "name":
        return h.name ?? "";
      case "owner":
        return h.owner_name ?? "";
      case "contact":
        return h.owner_email || h.owner_phone || "";
      case "plan":
        return h.subscription_plan_name ?? "";
      case "due":
        return h.monthly_due != null ? Number(h.monthly_due) : "";
      case "branches":
        return h.branch_count ?? 0;
      case "status":
        return (
          t.hotels.statuses?.[h.subscription_status] ||
          h.subscription_status ||
          ""
        );
      case "ends":
        return formatDate(h.subscription_expires_at);
      case "daysLeft":
        return d ?? "";
      case "verification":
        return (
          VERIFICATION_LOOK[h.verification_status ?? "pending"] ||
          VERIFICATION_LOOK.pending
        ).label;
      case "online":
        return h.is_online ? "Online" : "In-store only";
      default:
        return "";
    }
  }

  function clearFilters() {
    setQ("");
    setOwnerQ("");
    setVerificationFilter("all");
    setQuick("all");
  }

  /* ---------- report ---------- */

  function buildTable(): string[][] {
    const header = exportCols.map((c) => LABEL[c.key]);
    const body = rows.map((h) =>
      exportCols.map((c) => String(reportValue(c.key, h))),
    );
    const total = exportCols.map((c) => {
      if (c.key === "name") return `TOTAL (${rows.length} hotels)`;
      if (c.key === "due") return String(sumDue(rows));
      if (c.key === "branches")
        return String(
          rows.reduce((n, h) => n + Number(h.branch_count || 0), 0),
        );
      return "";
    });
    return [header, ...body, total];
  }

  function downloadReport() {
    const csv = buildTable()
      .map((r) => r.map(csvEscape).join(","))
      .join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hotels-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setReportOpen(false);
    setToast(`Report downloaded · ${rows.length} hotels`);
  }

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(
        buildTable()
          .map((r) => r.join("\t"))
          .join("\n"),
      );
      setToast("Copied! Paste it into Excel or Google Sheets");
    } catch {
      setToast("Could not copy. Try Download instead");
    }
    setReportOpen(false);
  }

  /* ---------- friendly message ---------- */

  const headline = loading
    ? "Loading your hotels…"
    : hotels.length === 0
      ? "No hotels yet"
      : attentionHotels.length > 0
        ? `${attentionHotels.length} hotel${attentionHotels.length === 1 ? "" : "s"} need${attentionHotels.length === 1 ? "s" : ""} your attention`
        : "Everything looks great. Nothing needs your attention";

  const COL_ALIGN: Record<string, string> = {
    due: "text-end",
    branches: "text-center",
    daysLeft: "text-center",
  };

  function renderCell(key: string, h: any) {
    const vStatus = h.verification_status ?? "pending";
    const vLook = VERIFICATION_LOOK[vStatus] || VERIFICATION_LOOK.pending;
    const VIcon = vLook.icon;
    const ex = expiryLook(daysUntil(h.subscription_expires_at));
    const isUpdating = updatingId === h.id;
    const td = "px-4 py-3";

    switch (key) {
      case "name":
        return (
          <td key={key} className={td}>
            <div className="flex items-center gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${avatarClass(h.name)}`}
                aria-hidden
              >
                {initials(h.name)}
              </span>
              <div className="min-w-0">
                <Link
                  href={`/admin/hotels/${h.id}`}
                  className="block truncate font-semibold text-gray-900 hover:text-teal-700 dark:text-gray-100 dark:hover:text-teal-400"
                >
                  {h.name}
                </Link>
                {h.slug && (
                  <span className="block truncate text-xs text-gray-400">
                    {h.slug}
                  </span>
                )}
              </div>
            </div>
          </td>
        );
      case "owner":
        return (
          <td key={key} className={`${td} text-gray-700 dark:text-gray-300`}>
            {h.owner_name || "—"}
          </td>
        );
      case "contact":
        return (
          <td
            key={key}
            className={`${td} text-xs text-gray-600 dark:text-gray-300`}
          >
            {h.owner_email || h.owner_phone || "—"}
          </td>
        );
      case "plan":
        return (
          <td
            key={key}
            className={`${td} font-medium text-gray-800 dark:text-gray-200`}
          >
            {h.subscription_plan_name || "No plan"}
          </td>
        );
      case "due":
        return (
          <td
            key={key}
            className={`${td} text-end tabular-nums text-gray-700 dark:text-gray-300`}
          >
            {h.monthly_due != null
              ? Number(h.monthly_due).toLocaleString()
              : "—"}
          </td>
        );
      case "branches":
        return (
          <td
            key={key}
            className={`${td} text-center tabular-nums text-gray-700 dark:text-gray-300`}
          >
            {h.branch_count ?? 0}
          </td>
        );
      case "status":
        return (
          <td key={key} className={td}>
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                STATUS_LOOK[h.subscription_status] || STATUS_LOOK.inactive
              }`}
            >
              {t.hotels.statuses?.[h.subscription_status] ||
                h.subscription_status}
            </span>
          </td>
        );
      case "ends":
        return (
          <td key={key} className={td}>
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${ex.bar}`} />
              <div className="leading-tight">
                <div className={`text-xs font-semibold ${ex.textCls}`}>
                  {ex.text}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {h.subscription_expires_at
                    ? formatDate(h.subscription_expires_at)
                    : "—"}
                </div>
              </div>
            </div>
          </td>
        );
      case "daysLeft": {
        const d = daysUntil(h.subscription_expires_at);
        return (
          <td
            key={key}
            className={`${td} text-center tabular-nums ${ex.textCls}`}
          >
            {d ?? "—"}
          </td>
        );
      }
      case "verification":
        return (
          <td key={key} className={td}>
            <span
              className={`relative inline-flex items-center gap-1.5 rounded-full py-1 ps-2.5 pe-1.5 text-xs font-semibold ${vLook.cls}`}
            >
              {isUpdating ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <VIcon size={12} />
              )}
              <select
                value={vStatus}
                disabled={isUpdating}
                onChange={(e) =>
                  patchHotel(h.id, { verification_status: e.target.value })
                }
                className="cursor-pointer appearance-none bg-transparent pe-1 text-xs font-semibold outline-none"
                aria-label={`Verification for ${h.name}`}
              >
                {VERIFICATION_OPTIONS.map((o) => (
                  <option key={o} value={o} className="text-gray-900">
                    {VERIFICATION_LOOK[o].label}
                  </option>
                ))}
              </select>
              <ChevronDown size={12} />
            </span>
          </td>
        );
      case "online":
        return (
          <td key={key} className={td}>
            <button
              type="button"
              role="switch"
              aria-checked={!!h.is_online}
              disabled={isUpdating}
              onClick={() => patchHotel(h.id, { is_online: !h.is_online })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition disabled:opacity-50 ${
                h.is_online ? "bg-emerald-500" : "bg-gray-300 dark:bg-gray-600"
              }`}
              title={
                h.is_online
                  ? "Online ordering is on. Click to turn off"
                  : "In-store only. Click to turn online ordering on"
              }
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  h.is_online
                    ? "translate-x-5 rtl:-translate-x-5"
                    : "translate-x-0.5 rtl:-translate-x-0.5"
                }`}
              />
            </button>
          </td>
        );
      default:
        return <td key={key} className={td} />;
    }
  }

  /* ---------- render ---------- */

  return (
    <div className="mx-auto max-w-6xl p-6" dir={dir}>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: white !important; }
          .print-card { break-inside: avoid; box-shadow: none !important; }
        }
      `}</style>

      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#10243A] dark:text-[#EDEBE3]">
            {isOwner ? t.hotels.yourHotels : t.hotels.title}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
            <Sparkles size={14} className="text-teal-600" />
            {headline}
          </p>
        </div>

        <div className="no-print flex items-center gap-2">
          {/* One simple report button */}
          <div className="relative" ref={reportRef}>
            <button
              onClick={() => setReportOpen((o) => !o)}
              disabled={rows.length === 0}
              className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 focus:outline-none focus:ring-4 focus:ring-teal-100 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 dark:focus:ring-teal-900/40"
              aria-expanded={reportOpen}
            >
              <Download size={16} />
              Get report
              <ChevronDown size={14} />
            </button>
            {reportOpen && (
              <div className="absolute end-0 z-30 mt-2 w-72 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl dark:border-gray-700 dark:bg-gray-800">
                <p className="px-3 pb-1 pt-2 text-xs text-gray-500 dark:text-gray-400">
                  All {rows.length} hotel{rows.length === 1 ? "" : "s"} that
                  match your filters, with {exportCols.length} column
                  {exportCols.length === 1 ? "" : "s"}.{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setReportOpen(false);
                      setColsOpen(true);
                    }}
                    className="font-medium text-teal-700 underline hover:text-teal-800 dark:text-teal-400"
                  >
                    Choose columns
                  </button>
                </p>
                <button
                  onClick={downloadReport}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm hover:bg-teal-50 dark:hover:bg-gray-700"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                    <Download size={15} />
                  </span>
                  <span>
                    <span className="block font-medium text-gray-900 dark:text-gray-100">
                      Download for Excel
                    </span>
                    <span className="block text-xs text-gray-500 dark:text-gray-400">
                      Opens in Excel with totals
                    </span>
                  </span>
                </button>
                <button
                  onClick={copyReport}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm hover:bg-teal-50 dark:hover:bg-gray-700"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                    <Copy size={15} />
                  </span>
                  <span>
                    <span className="block font-medium text-gray-900 dark:text-gray-100">
                      Copy table
                    </span>
                    <span className="block text-xs text-gray-500 dark:text-gray-400">
                      Paste into Sheets or Excel
                    </span>
                  </span>
                </button>
                <button
                  onClick={() => {
                    setReportOpen(false);
                    setTimeout(() => window.print(), 50);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm hover:bg-teal-50 dark:hover:bg-gray-700"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
                    <Printer size={15} />
                  </span>
                  <span>
                    <span className="block font-medium text-gray-900 dark:text-gray-100">
                      Print or save as PDF
                    </span>
                    <span className="block text-xs text-gray-500 dark:text-gray-400">
                      A clean page to share
                    </span>
                  </span>
                </button>
              </div>
            )}
          </div>

          {canCreate && (
            <button
              onClick={() => router.push("/admin/hotels/create")}
              className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus:ring-4 focus:ring-teal-200 dark:focus:ring-teal-900/60"
            >
              <Plus size={16} />
              {t.hotels.create || t.hotels.addTitle || "Add hotel"}
            </button>
          )}
        </div>
      </div>

      {/* Summary tiles = filters */}
      {!loading && hotels.length > 0 && (
        <>
          <div className="no-print mb-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {tiles.map((x) => {
              const Icon = x.icon;
              const active = quick === x.key;
              return (
                <button
                  key={x.key}
                  onClick={() => setQuick(x.key)}
                  aria-pressed={active}
                  className={`flex items-center gap-3 rounded-2xl border bg-white p-4 text-start shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-teal-100 dark:bg-gray-800 dark:focus:ring-teal-900/40 ${
                    active
                      ? `border-transparent ring-2 ${x.ring}`
                      : "border-gray-200 dark:border-gray-700"
                  }`}
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${x.tint}`}
                  >
                    <Icon size={20} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-2xl font-bold leading-none text-gray-900 dark:text-gray-100">
                      {x.rows.length}
                    </span>
                    <span className="mt-1 block truncate text-sm font-medium text-gray-700 dark:text-gray-300">
                      {x.label}
                    </span>
                    <span className="block truncate text-xs text-gray-500 dark:text-gray-400">
                      {sumDue(x.rows).toLocaleString()} / month
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Progress to cheer people on */}
          <div className="no-print mb-6 rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="font-medium text-gray-700 dark:text-gray-200">
                {verifiedPct === 100
                  ? "All hotels are verified 🎉"
                  : `${verifiedPct}% of hotels verified`}
              </span>
              <span className="text-gray-500 dark:text-gray-400">
                Total {totalDue.toLocaleString()} / month
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-500 transition-all duration-500"
                style={{ width: `${verifiedPct}%` }}
              />
            </div>
          </div>
        </>
      )}

      {/* Search + sort */}
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            placeholder={t.hotels.searchByNamePlaceholder}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className={searchInput}
          />
        </div>

        {!isOwner && (
          <div className="relative min-w-[200px] flex-1">
            <User
              size={18}
              className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              placeholder={t.hotels.searchByOwnerPlaceholder}
              value={ownerQ}
              onChange={(e) => setOwnerQ(e.target.value)}
              className={searchInput}
            />
          </div>
        )}

        {isSuperAdmin && (
          <select
            value={verificationFilter}
            onChange={(e) => setVerificationFilter(e.target.value)}
            className={softSelect}
            aria-label="Verification"
          >
            <option value="all">Any verification</option>
            {VERIFICATION_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {VERIFICATION_LOOK[s].label}
              </option>
            ))}
          </select>
        )}

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortBy)}
          className={softSelect}
          aria-label="Sort by"
        >
          <option value="name">Sort: A to Z</option>
          <option value="expiry">Sort: Ending soonest</option>
          <option value="due">Sort: Highest monthly fee</option>
        </select>

        <div className="relative" ref={colsRef}>
          <button
            onClick={() => setColsOpen((o) => !o)}
            aria-expanded={colsOpen}
            className={`inline-flex items-center gap-2 rounded-full border bg-white px-4 py-2.5 text-sm font-medium shadow-sm transition focus:outline-none focus:ring-4 focus:ring-teal-100 dark:bg-gray-800 dark:focus:ring-teal-900/40 ${
              colsOpen
                ? "border-teal-500 text-teal-700 dark:text-teal-300"
                : "border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-700"
            }`}
          >
            <Columns3 size={16} />
            Columns
          </button>

          {colsOpen && (
            <div className="absolute end-0 z-30 mt-2 w-[22rem] max-w-[92vw] rounded-2xl border border-gray-200 bg-white p-3 shadow-xl dark:border-gray-700 dark:bg-gray-800">
              <p className="px-1 pb-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                Choose your columns
              </p>

              <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-6 gap-y-0.5 text-sm">
                <span />
                <span className="text-center text-xs font-semibold text-gray-500 dark:text-gray-400">
                  On screen
                </span>
                <span className="text-center text-xs font-semibold text-gray-500 dark:text-gray-400">
                  In report
                </span>

                <span className="pb-1 text-xs text-gray-400">Select</span>
                <span className="flex justify-center gap-2 pb-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setAllColumns("screen", true)}
                    className="text-teal-700 hover:underline dark:text-teal-400"
                  >
                    all
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllColumns("screen", false)}
                    className="text-gray-500 hover:underline dark:text-gray-400"
                  >
                    none
                  </button>
                </span>
                <span className="flex justify-center gap-2 pb-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setAllColumns("export", true)}
                    className="text-teal-700 hover:underline dark:text-teal-400"
                  >
                    all
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllColumns("export", false)}
                    className="text-gray-500 hover:underline dark:text-gray-400"
                  >
                    none
                  </button>
                </span>

                {availableCols.map((c) => (
                  <div key={c.key} className="contents">
                    <span className="py-1.5 ps-1 text-gray-800 dark:text-gray-200">
                      {LABEL[c.key]}
                      {c.locked && (
                        <span className="ms-1.5 text-[11px] text-gray-400">
                          always on
                        </span>
                      )}
                    </span>
                    <span className="flex justify-center">
                      <input
                        type="checkbox"
                        checked={!!c.locked || screenSet.has(c.key)}
                        disabled={c.locked}
                        onChange={() => toggleColumn("screen", c.key)}
                        aria-label={`Show ${LABEL[c.key]} on screen`}
                        className="h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500 disabled:opacity-50"
                      />
                    </span>
                    <span className="flex justify-center">
                      <input
                        type="checkbox"
                        checked={!!c.locked || exportSet.has(c.key)}
                        disabled={c.locked}
                        onChange={() => toggleColumn("export", c.key)}
                        aria-label={`Include ${LABEL[c.key]} in report`}
                        className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 disabled:opacity-50"
                      />
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-700">
                <button
                  type="button"
                  onClick={resetColumns}
                  className="text-sm text-gray-500 hover:text-gray-800 hover:underline dark:text-gray-400 dark:hover:text-gray-200"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setColsOpen(false)}
                  className="rounded-full bg-teal-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  Done
                </button>
              </div>
              <p className="mt-2 text-[11px] text-gray-400">
                Your choice is saved on this device.
              </p>
            </div>
          )}
        </div>

        {hasFilters && (
          <button
            onClick={clearFilters}
            className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            <X size={14} /> Reset
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Hotels table */}
      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <table className="w-full text-start text-sm">
          <thead>
            <tr className="bg-teal-50/70 text-xs font-semibold text-teal-900 dark:bg-teal-900/20 dark:text-teal-200">
              <th className="w-12 px-4 py-3 text-center">#</th>
              {screenCols.map((c) => (
                <th
                  key={c.key}
                  className={`whitespace-nowrap px-4 py-3 ${COL_ALIGN[c.key] || "text-start"}`}
                >
                  {LABEL[c.key]}
                </th>
              ))}
              {hasActions && (
                <th className="no-print px-4 py-3 text-end">
                  {t.common.actions}
                </th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i}>
                  <td colSpan={colCount} className="px-4 py-3">
                    <div className="h-8 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-700" />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={colCount} className="px-4 py-16 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300">
                      <Building2 size={26} />
                    </span>
                    <p className="text-base font-medium text-gray-800 dark:text-gray-100">
                      {t.hotels.noResults}
                    </p>
                    <div className="flex gap-2">
                      {hasFilters && (
                        <button
                          onClick={clearFilters}
                          className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                        >
                          Show all hotels
                        </button>
                      )}
                      {canCreate && (
                        <button
                          onClick={() => router.push("/admin/hotels/create")}
                          className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                        >
                          <Plus size={15} /> Add a hotel
                        </button>
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              pagedRows.map((h, i) => (
                <tr
                  key={h.id}
                  className="transition-colors hover:bg-teal-50/50 dark:hover:bg-gray-700/40"
                >
                  <td className="px-4 py-3 text-center text-xs text-gray-400">
                    {(safePage - 1) * pageSize + i + 1}
                  </td>
                  {screenCols.map((c) => renderCell(c.key, h))}
                  {hasActions && (
                    <td className="no-print px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {canEdit && (
                          <Link
                            href={`/admin/hotels/${h.id}`}
                            className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-700 transition hover:bg-teal-100 dark:bg-teal-900/30 dark:text-teal-300 dark:hover:bg-teal-900/50"
                          >
                            <Settings2 size={13} />
                            {t.hotels.manage}
                          </Link>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            disabled={deletingId === h.id}
                            onClick={() => handleDelete(h.id, h.name)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-900/30"
                            title={t.hotels.delete}
                            aria-label={`${t.hotels.delete} ${h.name}`}
                          >
                            {deletingId === h.id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Trash2 size={14} />
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>

          {/* Totals for every hotel matching the filters */}
          {!loading && rows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-teal-100 bg-teal-50/70 text-sm font-semibold text-teal-900 dark:border-teal-900/40 dark:bg-teal-900/20 dark:text-teal-200">
                <td className="px-4 py-3" />
                {screenCols.map((c) => (
                  <td
                    key={c.key}
                    className={`whitespace-nowrap px-4 py-3 tabular-nums ${COL_ALIGN[c.key] || ""}`}
                  >
                    {c.key === "name"
                      ? `Total · ${rows.length} hotel${rows.length === 1 ? "" : "s"}`
                      : c.key === "due"
                        ? sumDue(rows).toLocaleString()
                        : c.key === "branches"
                          ? rows
                              .reduce(
                                (n, h) => n + Number(h.branch_count || 0),
                                0,
                              )
                              .toLocaleString()
                          : ""}
                  </td>
                ))}
                {hasActions && <td className="no-print" />}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {!loading && rows.length > 0 && (
        <div className="no-print mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Showing{" "}
            <b className="text-gray-800 dark:text-gray-200">
              {firstShown}–{lastShown}
            </b>{" "}
            of <b className="text-gray-800 dark:text-gray-200">{rows.length}</b>{" "}
            hotel
            {rows.length === 1 ? "" : "s"} · {sumDue(rows).toLocaleString()} /
            month
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              Per page
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                {[10, 25, 50, 100].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>

            {totalPages > 1 && (
              <nav className="flex items-center gap-1" aria-label="Pages">
                <button
                  onClick={() => setPage(safePage - 1)}
                  disabled={safePage === 1}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 rtl:rotate-180"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>
                {pageNumbers.map((n, i) =>
                  n === "gap" ? (
                    <span key={`g${i}`} className="px-1 text-gray-400">
                      …
                    </span>
                  ) : (
                    <button
                      key={n}
                      onClick={() => setPage(n)}
                      aria-current={n === safePage ? "page" : undefined}
                      className={`h-9 min-w-9 rounded-full px-3 text-sm font-medium transition ${
                        n === safePage
                          ? "bg-teal-600 text-white"
                          : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                      }`}
                    >
                      {n}
                    </button>
                  ),
                )}
                <button
                  onClick={() => setPage(safePage + 1)}
                  disabled={safePage === totalPages}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 rtl:rotate-180"
                  aria-label="Next page"
                >
                  <ChevronRight size={16} />
                </button>
              </nav>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-6 start-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-gray-900 px-5 py-2.5 text-sm text-white shadow-xl"
        >
          <Check size={15} className="text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}
