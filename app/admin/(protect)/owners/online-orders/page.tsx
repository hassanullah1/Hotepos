"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Globe,
  RefreshCw,
  Search,
  Clock,
  ArrowLeft,
  Loader2,
  TrendingUp,
  Package,
} from "lucide-react";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { useAdminPreferences } from "@/providers/AdminPreferencesProvider";
import OrdersTable from "./OrdersTable";

function escapeHtml(s: string) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      (
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }) as Record<string, string>
      )[c],
  );
}

export default function AdminOnlineOrdersPage() {
  const router = useRouter();
  const { dir } = useAdminPreferences();

  const [me, setMe] = useState<any>(null);
  const [loadingMe, setLoadingMe] = useState(true);

  const [branches, setBranches] = useState<any[]>([]);
  const [branchId, setBranchId] = useState("");
  const [loadingBranches, setLoadingBranches] = useState(false);

  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [orders, setOrders] = useState<any[]>([]);
  const [counts, setCounts] = useState({
    all: 0,
    active: 0,
    completed: 0,
    cancelled: 0,
    refunded: 0,
    unpaid: 0,
  });
  const [stats, setStats] = useState({ totalRevenue: 0, completedOrders: 0 });

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const pollRef = useRef<any>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetchWithAuth("/api/auth/me");
        if (!res.ok) {
          if (res.status === 401) return router.push("/hotel/login");
          throw new Error("Failed to load user");
        }
        const data = await res.json();
        setMe(data.user);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoadingMe(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isOwner = me?.role === "hotel_owner";
  const isBranchManager = me?.role === "branch_manager";

  useEffect(() => {
    if (!me) return;
    if (isBranchManager && me.branch?.id) {
      setBranchId(me.branch.id);
      return;
    }
    if (isOwner && me.hotel_id) {
      (async () => {
        setLoadingBranches(true);
        try {
          const res = await fetchWithAuth(
            `/api/branches?hotel_id=${me.hotel_id}`,
          );
          if (!res.ok) throw new Error("Failed to load branches");
          const data = await res.json();
          const list = data.branches || [];
          setBranches(list);
          if (list.length === 1) setBranchId(list[0].id);
        } catch (err: any) {
          setError(err.message);
        } finally {
          setLoadingBranches(false);
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me]);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query.trim()), 350);
    return () => clearTimeout(id);
  }, [query]);

  const seqRef = useRef(0); // ignores old answers
  const busyRef = useRef(false);
  const moreRef = useRef<HTMLDivElement>(null);

  // silent = reload every page already on screen, without loading boxes
  async function fetchOrders(
    targetPage: number,
    replace: boolean,
    silent = false,
  ) {
    if (silent && busyRef.current) return;
    const seq = silent ? seqRef.current : ++seqRef.current;
    if (!silent) {
      busyRef.current = true;
      setLoading(replace);
      setLoadingMore(!replace);
    }
    setError("");

    try {
      const pages = silent
        ? Array.from({ length: page }, (_, i) => i + 1)
        : [targetPage];

      const results = await Promise.all(
        pages.map(async (n) => {
          const params = new URLSearchParams({
            filter,
            page: String(n),
            pageSize: "10",
          });
          if (branchId) params.set("branch_id", branchId);
          else if (isOwner && me?.hotel_id) params.set("hotel_id", me.hotel_id);
          if (debouncedQuery) params.set("q", debouncedQuery);

          const res = await fetchWithAuth(
            `/api/owners/online-orders?${params}`,
          );
          if (res.status === 401) router.push("/hotel/login");
          if (!res.ok) throw new Error("Failed to load orders");
          return res.json();
        }),
      );
      if (seq !== seqRef.current) return;

      const data = results[0];
      const list = results.flatMap((r) => r.orders);
      setOrders((prev) => {
        const all = replace ? list : [...prev, ...list];
        // a new order can move an old one to the next page: remove doubles
        return Array.from(new Map(all.map((o: any) => [o.id, o])).values());
      });
      setCounts(data.counts || counts);
      setStats(data.stats || stats);
      setTotalPages(data.totalPages || 1);
      if (!silent) setPage(targetPage);
    } catch (err: any) {
      if (seq === seqRef.current) setError(err.message);
    } finally {
      if (!silent && seq === seqRef.current) {
        busyRef.current = false;
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }

  // load the next 10 when the user scrolls near the bottom
  useEffect(() => {
    const el = moreRef.current;
    if (!el || loading || loadingMore || error || page >= totalPages) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        fetchOrders(page + 1, false);
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, totalPages, loading, loadingMore, error, orders]);

  useEffect(() => {
    if (loadingMe || !me) return;
    fetchOrders(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadingMe, me, branchId, filter, debouncedQuery]);

  useEffect(() => {
    if (loadingMe || !me) return;
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(() => fetchOrders(1, true, true), 20000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadingMe, me, branchId, filter, debouncedQuery, page]);

  function printOrder(order: any) {
    const buyer = order.buyers || {};
    const branch = order.branches || {};
    const d = order.online_details || null;
    const isDelivery = order.order_type === "delivery";
    const created = new Date(order.created_at).toLocaleString();

    const rowsHtml = order.order_items
      .map(
        (i: any) => `<tr>
          <td>${i.quantity} × ${escapeHtml(i.menu_items?.name || "Item")}</td>
          <td style="text-align:right">${Number(i.line_total).toFixed(2)}</td>
        </tr>`,
      )
      .join("");

    const deliveryBlock = d
      ? `
        <hr/>
        <div><strong>${isDelivery ? "DELIVERY TO" : "PICKUP BY"}</strong></div>
        <div>${escapeHtml(d.contact_name || buyer.full_name || "")}</div>
        <div>TEL: ${escapeHtml(d.contact_phone || buyer.phone || "")}</div>
        ${
          isDelivery && d.delivery_address
            ? `<div>${escapeHtml(d.delivery_address)}${d.delivery_city ? `, ${escapeHtml(d.delivery_city)}` : ""}</div>`
            : ""
        }
        ${isDelivery && d.delivery_notes ? `<div class="muted">Note: ${escapeHtml(d.delivery_notes)}</div>` : ""}
        ${
          d.delivery_lat != null && d.delivery_lng != null
            ? `<div class="muted" dir="ltr">GPS: ${Number(d.delivery_lat).toFixed(5)}, ${Number(d.delivery_lng).toFixed(5)}</div>`
            : ""
        }
      `
      : "";

    const html = `<!doctype html><html><head><meta charset="utf-8"/>
      <title>${escapeHtml(order.order_number)}</title>
      <style>
        body{font-family:ui-monospace,Menlo,monospace;padding:16px;max-width:320px}
        h1{font-size:16px;margin:0 0 4px}
        .muted{color:#666;font-size:12px;margin-bottom:8px}
        table{width:100%;border-collapse:collapse;font-size:13px}
        td{padding:3px 0}
        hr{border:none;border-top:1px dashed #999;margin:8px 0}
        .total{font-weight:700;font-size:14px;text-align:right}
        .center{text-align:center}
      </style></head><body>
      <div class="center">
        <h1>${escapeHtml(branch.name || "")}</h1>
        <div class="muted">${created}</div>
        <div class="muted">${escapeHtml(order.order_number)}</div>
      </div>
      ${deliveryBlock}
      <hr/>
      <table>${rowsHtml}</table>
      <hr/>
      <div class="total">TOTAL: ${Number(order.total_amount).toFixed(2)} ${branch.currency || "AFN"}</div>
      <hr/>
      <div class="center muted">${d ? (isDelivery ? "Delivery" : "Pickup") : "POS"} order</div>
      <script>window.onload=()=>{window.print();setTimeout(()=>window.close(),300);}</script>
      </body></html>`;
    const w = window.open("", "_blank", "width=360,height=640");
    if (!w) return;
    w.document.open();
    w.document.write(html);
    w.document.close();
  }

  const tabs = useMemo(
    () => [
      { key: "all", label: "All", count: counts.all },
      { key: "active", label: "Active", count: counts.active },
      { key: "completed", label: "Completed", count: counts.completed },
      { key: "cancelled", label: "Cancelled", count: counts.cancelled },
      { key: "refunded", label: "Refunded", count: counts.refunded },
    ],
    [counts],
  );

  if (loadingMe) {
    return (
      <div
        className="min-h-screen bg-[#F4FAF9] dark:bg-[#0B2624] flex items-center justify-center p-6"
        dir={dir}
      >
        <Loader2 className="h-6 w-6 animate-spin text-teal-600 dark:text-teal-400" />
      </div>
    );
  }

  const statCard =
    "rounded-2xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-teal-950/60 px-4 py-3";
  const statLabel =
    "flex items-center gap-2 text-[10px] uppercase tracking-wider text-teal-700/70 dark:text-teal-300/70 font-semibold";
  const statValue = "mt-1 text-xl font-bold tabular-nums";

  return (
    <div className="min-h-screen p-4" dir={dir}>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/admin/orders"
              className="h-9 w-9 rounded-full flex items-center justify-center border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900/40 shrink-0"
              title="Back to orders"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            </Link>
            <div className="h-10 w-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-sm shrink-0">
              <Globe className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold text-teal-950 dark:text-teal-50 leading-tight whitespace-nowrap">
                Online order history
              </h1>
              <p className="text-[11px] text-teal-700/70 dark:text-teal-300/70">
                All orders placed by buyers from the public site
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isOwner && (
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                disabled={loadingBranches}
                className="bg-white dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-full px-3 py-1.5 text-xs text-teal-800 dark:text-teal-200 focus:outline-none disabled:opacity-50"
              >
                <option value="">All branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
            {isBranchManager && (
              <span className="text-xs text-teal-700/70 dark:text-teal-300/70 whitespace-nowrap px-2 py-1.5 rounded-full border border-teal-200 dark:border-teal-800">
                {me?.branch?.name || "My branch"}
              </span>
            )}

            <button
              onClick={() => fetchOrders(1, true)}
              disabled={loading}
              title="Refresh"
              className="h-9 w-9 rounded-full flex items-center justify-center border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900/40 disabled:opacity-40"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="mb-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className={statCard}>
            <div className={statLabel}>
              <TrendingUp className="h-3 w-3" />
              Revenue (completed)
            </div>
            <div className={`${statValue} text-teal-950 dark:text-teal-50`}>
              {stats.totalRevenue.toFixed(2)}
              <span className="ms-1 text-[10px] font-medium opacity-60">
                AFN
              </span>
            </div>
          </div>

          <div className={statCard}>
            <div className={statLabel}>
              <Package className="h-3 w-3" />
              Completed orders
            </div>
            <div className={`${statValue} text-teal-950 dark:text-teal-50`}>
              {stats.completedOrders}
            </div>
          </div>

          <div className={`col-span-2 sm:col-span-1 ${statCard}`}>
            <div className={statLabel}>
              <Clock className="h-3 w-3" />
              Waiting for payment
            </div>
            <div className={`${statValue} text-amber-600 dark:text-amber-300`}>
              {counts.unpaid}
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="mb-3 relative">
          <Search className="absolute top-1/2 -translate-y-1/2 ltr:left-3 rtl:right-3 h-4 w-4 text-teal-400 pointer-events-none" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by order #, buyer name, phone, email, address or restaurant…"
            className="w-full rounded-full border border-teal-200 dark:border-teal-800 bg-white dark:bg-teal-950/40 ltr:pl-10 rtl:pr-10 ltr:pr-4 rtl:pl-4 py-2.5 text-sm text-teal-900 dark:text-teal-100 placeholder:text-teal-500/60 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-400"
          />
        </div>

        {/* Tabs */}
        <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-teal-600 text-white shadow-sm"
                    : "bg-white dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 hover:bg-teal-50 dark:hover:bg-teal-900/40"
                }`}
              >
                {tab.label}
                <span
                  className={`text-[10px] font-semibold rounded-full px-1.5 ${
                    active
                      ? "bg-white/25 text-white"
                      : "bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Error */}
        {error && !loading && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-900 px-3 py-2 text-sm text-red-700 dark:text-red-300">
            <span>{error}</span>
            <button
              onClick={() => fetchOrders(1, true)}
              className="text-[11px] font-semibold rounded-full border border-red-300 dark:border-red-800 px-2.5 py-0.5 hover:bg-red-100 dark:hover:bg-red-900/40"
            >
              Retry
            </button>
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-32 rounded-2xl bg-teal-100/40 dark:bg-teal-900/20 animate-pulse"
              />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-16 rounded-2xl border border-dashed border-teal-200 dark:border-teal-800">
            <Globe className="h-8 w-8 text-teal-300 dark:text-teal-700 mb-2" />
            <p className="text-sm text-teal-700/70 dark:text-teal-300/70">
              {filter === "all"
                ? "No online orders yet."
                : `No ${filter} orders.`}
            </p>
            <p className="text-xs text-teal-700/50 dark:text-teal-300/50 mt-1">
              Orders placed by buyers from the public site will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <OrdersTable
              orders={orders}
              onPrint={printOrder}
              onChanged={() => fetchOrders(1, true, true)}
            />

            {page < totalPages && (
              <div ref={moreRef} className="flex justify-center py-4">
                <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
