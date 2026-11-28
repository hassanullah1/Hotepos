"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Package,
  Boxes,
  AlertTriangle,
  ShoppingCart,
  ClipboardCheck,
  Pencil,
  Trash2,
  X,
  Loader2,
  History,
  Search,
  TrendingDown,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { useAdminPreferences } from "@/providers/AdminPreferencesProvider";

const inputClass =
  "w-full text-sm border border-teal-200 dark:border-teal-800 rounded-lg px-3 py-2 bg-white dark:bg-teal-900/40 text-teal-900 dark:text-teal-100 placeholder:text-teal-400/70 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 disabled:opacity-50";
const labelClass =
  "block text-xs font-medium text-teal-800 dark:text-teal-200 mb-1.5";

function formatRelative(date, t) {
  if (!date) return "—";
  const d = new Date(date);
  const diff = Date.now() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return t.inventory?.justNow || "just now";
  if (minutes < 60) return `${minutes}${t.inventory?.minutesShort || "m"}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}${t.inventory?.hoursShort || "h"}`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}${t.inventory?.daysShort || "d"}`;
  return d.toLocaleDateString(undefined, { day: "2-digit", month: "short" });
}

function changeTypeLabel(type, t) {
  const key = String(type || "").toLowerCase();
  return (
    t.inventory?.changeType?.[key] ||
    t.inventory?.changeType?.other ||
    type ||
    "—"
  );
}

export default function InventoryPage() {
  const router = useRouter();
  const { t, dir } = useAdminPreferences();

  const [me, setMe] = useState(null);
  const [branches, setBranches] = useState([]);
  const [branchId, setBranchId] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [lowOnly, setLowOnly] = useState(false);

  const [addForm, setAddForm] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [buyForm, setBuyForm] = useState(null);
  const [countForm, setCountForm] = useState(null);
  const [historyFor, setHistoryFor] = useState(null);
  const [history, setHistory] = useState([]);
  const [saving, setSaving] = useState(false);

  const isOwner = me?.role === "hotel_owner";

  useEffect(() => {
    (async () => {
      const res = await fetchWithAuth("/api/auth/me");
      if (res.status === 401) return router.push("/login");
      const data = await res.json().catch(() => ({}));
      if (data.user) setMe(data.user);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!me) return;
    (async () => {
      if (me.role === "branch_manager" && me.branch?.id) {
        setBranches([{ id: me.branch.id, name: me.branch.name }]);
        setBranchId(me.branch.id);
      } else if (me.role === "hotel_owner") {
        const res = await fetchWithAuth("/api/owners/hotel");
        const data = await res.json().catch(() => ({}));
        const hotelId = data.selectedHotelId || data.hotels?.[0]?.id;
        if (hotelId) {
          const bRes = await fetchWithAuth(`/api/branches?hotel_id=${hotelId}`);
          const bData = await bRes.json().catch(() => ({}));
          setBranches(bData.branches || []);
          if (bData.branches?.[0]?.id) setBranchId(bData.branches[0].id);
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me]);

  async function loadItems() {
    if (!branchId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ branch_id: branchId });
      if (search) params.set("q", search);
      if (lowOnly) params.set("low", "1");
      const res = await fetchWithAuth(`/api/owners/inventory-items?${params}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      setItems(data.items || []);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId, lowOnly]);

  useEffect(() => {
    const id = setTimeout(loadItems, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  async function loadHistory(item) {
    setHistoryFor(item);
    setHistory([]);
    const res = await fetchWithAuth(
      `/api/owners/inventory-transactions?item_id=${item.id}&limit=50`,
    );
    const data = await res.json().catch(() => ({}));
    setHistory(data.transactions || []);
  }

  async function saveAdd(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetchWithAuth("/api/owners/inventory-items", {
        method: "POST",
        body: JSON.stringify({
          branch_id: branchId,
          name: addForm.name,
          unit: addForm.unit || null,
          reorder_level: Number(addForm.reorder_level || 0),
          opening_quantity: Number(addForm.opening_quantity || 0),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      setAddForm(null);
      loadItems();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveEdit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetchWithAuth(
        `/api/owners/inventory-items/${editForm.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            name: editForm.name,
            unit: editForm.unit,
            reorder_level: Number(editForm.reorder_level || 0),
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      setEditForm(null);
      loadItems();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveBuy(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetchWithAuth("/api/owners/inventory-transactions", {
        method: "POST",
        body: JSON.stringify({
          inventory_item_id: buyForm.item.id,
          change_type: "purchase",
          quantity_change: Number(buyForm.qty),
          expense_amount: Number(buyForm.expense_amount || 0),
          vendor_name: buyForm.vendor_name || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      setBuyForm(null);
      loadItems();
      if (historyFor?.id === buyForm.item.id) loadHistory(buyForm.item);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveCount(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const counted = Number(countForm.counted);
      const diff = counted - countForm.item.quantity_on_hand;
      if (diff === 0) {
        setCountForm(null);
        setSaving(false);
        return;
      }
      const res = await fetchWithAuth("/api/owners/inventory-transactions", {
        method: "POST",
        body: JSON.stringify({
          inventory_item_id: countForm.item.id,
          change_type: "adjustment",
          quantity_change: diff,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      setCountForm(null);
      loadItems();
      if (historyFor?.id === countForm.item.id) loadHistory(countForm.item);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(item) {
    const msg = (t.inventory?.confirmDelete || 'Delete "{name}"?').replace(
      "{name}",
      item.name,
    );
    if (!confirm(msg)) return;
    const res = await fetchWithAuth(`/api/owners/inventory-items/${item.id}`, {
      method: "DELETE",
    });
    if (!res.ok) return alert(t.inventory?.deleteFailed || "Failed to delete");
    loadItems();
  }

  const lowCount = useMemo(() => items.filter((i) => i.is_low).length, [items]);

  if (!me) {
    return (
      <div className="min-h-screen flex items-center justify-center" dir={dir}>
        <Loader2 className="animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-10" dir={dir}>
      <div className="max-w-6xl mx-auto px-4 pt-4 space-y-4">
        {/* ─── HERO ──────────────────────────────────────────── */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-600 via-teal-700 to-teal-900 text-white shadow-xl shadow-teal-900/20">
          <div
            aria-hidden
            className="absolute -top-16 -end-16 h-56 w-56 rounded-full bg-white/10"
          />
          <div
            aria-hidden
            className="absolute -bottom-20 start-1/3 h-48 w-48 rounded-full bg-teal-400/20"
          />

          <div className="relative p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-4 min-w-0">
                <div className="h-16 w-16 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center shrink-0 ring-4 ring-white/30">
                  <Boxes className="h-7 w-7" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl font-bold leading-tight truncate">
                    {t.inventory?.title || "Inventory"}
                  </h1>
                  <div className="flex items-center gap-2 text-xs text-teal-50/90 mt-1">
                    {branches.length > 1 ? (
                      <select
                        value={branchId}
                        onChange={(e) => setBranchId(e.target.value)}
                        className="bg-white/10 rounded-full px-2.5 py-1 text-xs text-teal-50 border-0 focus:outline-none"
                      >
                        {branches.map((b) => (
                          <option
                            key={b.id}
                            value={b.id}
                            className="text-teal-950"
                          >
                            {b.name}
                          </option>
                        ))}
                      </select>
                    ) : branches[0] ? (
                      <span className="bg-white/10 rounded-full px-2.5 py-1">
                        {branches[0].name}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={loadItems}
                title={t.inventory?.refresh || "Refresh"}
                className="h-9 w-9 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/25 transition-colors shrink-0"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
              <StatPill
                icon={<Package className="h-3.5 w-3.5" />}
                label={t.inventory?.totalItems || "Total items"}
                value={items.length}
              />
              <StatPill
                icon={<TrendingDown className="h-3.5 w-3.5" />}
                label={t.inventory?.lowItems || "Low stock"}
                value={lowCount}
                tone={lowCount > 0 ? "warn" : "ok"}
              />
              <StatPill
                icon={<AlertTriangle className="h-3.5 w-3.5" />}
                label={t.inventory?.showing || "Showing"}
                value={items.length}
              />
            </div>
          </div>
        </section>

        {/* ─── ERROR ─────────────────────────────────────────── */}
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-900 px-4 py-2.5 text-sm text-red-700 dark:text-red-300 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {/* ─── TOOLBAR ───────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute top-1/2 -translate-y-1/2 start-3 h-4 w-4 text-teal-500/70 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.inventory?.searchPlaceholder || "Search by name…"}
              className={inputClass + " ps-9"}
            />
          </div>

          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-teal-200 dark:border-teal-800 bg-white dark:bg-teal-900/40 text-sm text-teal-800 dark:text-teal-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={lowOnly}
              onChange={(e) => setLowOnly(e.target.checked)}
              className="h-4 w-4 rounded border-teal-300 text-teal-600 focus:ring-teal-500"
            />
            {t.inventory?.lowOnly || "Low only"}
          </label>

          <button
            onClick={() =>
              setAddForm({
                name: "",
                unit: "kg",
                reorder_level: 0,
                opening_quantity: 0,
              })
            }
            disabled={!branchId}
            className="ms-auto inline-flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 rounded-full text-sm font-semibold disabled:opacity-50"
          >
            <Plus size={15} /> {t.inventory?.addItem || "Add item"}
          </button>
        </div>

        {/* ─── TABLE ─────────────────────────────────────────── */}
        {loading ? (
          <div className="rounded-3xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-teal-950/40 p-6">
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-10 rounded-lg bg-teal-100/40 dark:bg-teal-900/20 animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-teal-200 dark:border-teal-800 px-6 py-14 text-center bg-white/40 dark:bg-teal-950/20">
            <Package className="h-10 w-10 mx-auto mb-3 text-teal-400" />
            <p className="font-semibold text-teal-900 dark:text-teal-100 mb-1">
              {search || lowOnly
                ? t.inventory?.noMatches || "No matches for your search"
                : t.inventory?.empty || "No inventory items yet"}
            </p>
            <p className="text-sm text-teal-700/70 dark:text-teal-300/70 max-w-md mx-auto">
              {search || lowOnly
                ? t.inventory?.noMatchesHint ||
                  "Try a different search or clear the filter."
                : t.inventory?.emptyHint ||
                  'Add "Basmati Rice" (unit kg) or "Coca-Cola" (unit piece), then record a purchase.'}
            </p>
          </div>
        ) : (
          <div className="rounded-3xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-teal-950/40 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-teal-50 dark:bg-teal-900/40 text-teal-800 dark:text-teal-200">
                    <th className="text-start font-medium px-4 py-3">
                      {t.inventory?.name || "Item"}
                    </th>
                    <th className="text-start font-medium px-4 py-3 w-24">
                      {t.inventory?.unit || "Unit"}
                    </th>
                    <th className="text-start font-medium px-4 py-3 w-32">
                      {t.inventory?.onHand || "On hand"}
                    </th>
                    <th className="text-start font-medium px-4 py-3 w-32">
                      {t.inventory?.reorderLevel || "Reorder at"}
                    </th>
                    <th className="text-start font-medium px-4 py-3 w-32">
                      {t.inventory?.updated || "Updated"}
                    </th>
                    <th className="text-end font-medium px-4 py-3 w-[220px]">
                      {t.inventory?.actions || "Actions"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-teal-100 dark:divide-teal-800/60">
                  {items.map((item) => (
                    <tr
                      key={item.id}
                      className={`hover:bg-teal-50/50 dark:hover:bg-teal-900/20 transition-colors ${
                        item.is_low ? "bg-amber-50/40 dark:bg-amber-950/10" : ""
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="font-medium text-teal-950 dark:text-teal-50">
                          {item.name}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-teal-700 dark:text-teal-300">
                        {item.unit || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-teal-950 dark:text-teal-50 tabular-nums">
                            {item.quantity_on_hand}
                          </span>
                          {item.is_low && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {t.inventory?.low || "LOW"}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-teal-700/80 dark:text-teal-300/80 tabular-nums">
                        {item.reorder_level}
                      </td>
                      <td className="px-4 py-3 text-teal-700/70 dark:text-teal-300/70 text-xs">
                        {formatRelative(item.updated_at, t)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <IconButton
                            icon={<ShoppingCart size={14} />}
                            title={t.inventory?.buy || "Buy / receive"}
                            onClick={() =>
                              setBuyForm({
                                item,
                                qty: "",
                                expense_amount: "",
                                vendor_name: "",
                              })
                            }
                            tone="emerald"
                          />
                          <IconButton
                            icon={<ClipboardCheck size={14} />}
                            title={t.inventory?.count || "Count"}
                            onClick={() =>
                              setCountForm({
                                item,
                                counted: String(item.quantity_on_hand),
                              })
                            }
                            tone="teal"
                          />
                          <IconButton
                            icon={<History size={14} />}
                            title={t.inventory?.history || "History"}
                            onClick={() => loadHistory(item)}
                            tone="neutral"
                          />
                          <IconButton
                            icon={<Pencil size={14} />}
                            title={t.common?.edit || "Edit"}
                            onClick={() =>
                              setEditForm({
                                ...item,
                                reorder_level: String(item.reorder_level),
                              })
                            }
                            tone="teal"
                          />
                          {isOwner && (
                            <IconButton
                              icon={<Trash2 size={14} />}
                              title={t.common?.delete || "Delete"}
                              onClick={() => deleteItem(item)}
                              tone="red"
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ─── MODALS ─────────────────────────────────────────── */}
      {addForm && (
        <Modal
          title={t.inventory?.addTitle || "Add inventory item"}
          dir={dir}
          onClose={() => setAddForm(null)}
          saving={saving}
        >
          <form onSubmit={saveAdd} className="space-y-3">
            <Field label={(t.inventory?.name || "Name") + " *"}>
              <input
                required
                autoFocus
                value={addForm.name}
                onChange={(e) =>
                  setAddForm({ ...addForm, name: e.target.value })
                }
                className={inputClass}
                placeholder={t.inventory?.namePlaceholder || "Basmati Rice"}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t.inventory?.unit || "Unit"}>
                <input
                  value={addForm.unit}
                  onChange={(e) =>
                    setAddForm({ ...addForm, unit: e.target.value })
                  }
                  className={inputClass}
                  placeholder="kg / piece"
                />
              </Field>
              <Field label={t.inventory?.reorderLevel || "Reorder level"}>
                <input
                  type="number"
                  min="0"
                  step="0.001"
                  value={addForm.reorder_level}
                  onChange={(e) =>
                    setAddForm({ ...addForm, reorder_level: e.target.value })
                  }
                  className={inputClass}
                  dir="ltr"
                />
              </Field>
            </div>
            <Field
              label={t.inventory?.openingLabel || "Opening quantity (optional)"}
            >
              <input
                type="number"
                min="0"
                step="0.001"
                value={addForm.opening_quantity}
                onChange={(e) =>
                  setAddForm({ ...addForm, opening_quantity: e.target.value })
                }
                className={inputClass}
                dir="ltr"
              />
            </Field>
            <Footer onClose={() => setAddForm(null)} saving={saving} t={t} />
          </form>
        </Modal>
      )}

      {editForm && (
        <Modal
          title={t.inventory?.editTitle || "Edit item"}
          dir={dir}
          onClose={() => setEditForm(null)}
          saving={saving}
        >
          <form onSubmit={saveEdit} className="space-y-3">
            <Field label={(t.inventory?.name || "Name") + " *"}>
              <input
                required
                value={editForm.name}
                onChange={(e) =>
                  setEditForm({ ...editForm, name: e.target.value })
                }
                className={inputClass}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t.inventory?.unit || "Unit"}>
                <input
                  value={editForm.unit || ""}
                  onChange={(e) =>
                    setEditForm({ ...editForm, unit: e.target.value })
                  }
                  className={inputClass}
                />
              </Field>
              <Field label={t.inventory?.reorderLevel || "Reorder level"}>
                <input
                  type="number"
                  min="0"
                  step="0.001"
                  value={editForm.reorder_level}
                  onChange={(e) =>
                    setEditForm({ ...editForm, reorder_level: e.target.value })
                  }
                  className={inputClass}
                  dir="ltr"
                />
              </Field>
            </div>
            <p className="text-[11px] text-teal-700/60 dark:text-teal-300/60">
              {t.inventory?.editHint ||
                'To change stock, use "Buy / receive" or "Count" — that keeps the audit trail.'}
            </p>
            <Footer onClose={() => setEditForm(null)} saving={saving} t={t} />
          </form>
        </Modal>
      )}

      {buyForm && (
        <Modal
          title={`${t.inventory?.buy || "Buy / receive"} — ${buyForm.item.name}`}
          dir={dir}
          onClose={() => setBuyForm(null)}
          saving={saving}
        >
          <form onSubmit={saveBuy} className="space-y-3">
            <div className="text-xs text-teal-700/70 dark:text-teal-300/70">
              {t.inventory?.currentStock || "Current stock"}:{" "}
              <b>
                {buyForm.item.quantity_on_hand} {buyForm.item.unit || ""}
              </b>
            </div>
            <Field
              label={`${t.inventory?.qtyReceived || "Quantity received"} (${buyForm.item.unit || "units"}) *`}
            >
              <input
                required
                autoFocus
                type="number"
                step="0.001"
                min="0.001"
                value={buyForm.qty}
                onChange={(e) =>
                  setBuyForm({ ...buyForm, qty: e.target.value })
                }
                className={inputClass}
                dir="ltr"
                placeholder="400"
              />
            </Field>
            <Field label={(t.inventory?.totalPaid || "Total paid") + " *"}>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={buyForm.expense_amount}
                onChange={(e) =>
                  setBuyForm({ ...buyForm, expense_amount: e.target.value })
                }
                className={inputClass}
                dir="ltr"
                placeholder="24000"
              />
              <p className="text-[11px] text-teal-700/60 dark:text-teal-300/60 mt-1">
                {t.inventory?.paidHint ||
                  "Recorded as an expense → it will subtract from your profit."}
              </p>
            </Field>
            <Field label={t.inventory?.supplier || "Supplier (optional)"}>
              <input
                value={buyForm.vendor_name}
                onChange={(e) =>
                  setBuyForm({ ...buyForm, vendor_name: e.target.value })
                }
                className={inputClass}
                placeholder={
                  t.inventory?.supplierPlaceholder || "Local wholesaler"
                }
              />
            </Field>
            <Footer onClose={() => setBuyForm(null)} saving={saving} t={t} />
          </form>
        </Modal>
      )}

      {countForm && (
        <Modal
          title={`${t.inventory?.count || "Count"} — ${countForm.item.name}`}
          dir={dir}
          onClose={() => setCountForm(null)}
          saving={saving}
        >
          <form onSubmit={saveCount} className="space-y-3">
            <div className="text-xs text-teal-700/70 dark:text-teal-300/70">
              {t.inventory?.systemSays || "System says"}:{" "}
              <b>
                {countForm.item.quantity_on_hand} {countForm.item.unit || ""}
              </b>
            </div>
            <Field
              label={`${t.inventory?.actualCounted || "Actual counted"} (${countForm.item.unit || "units"}) *`}
            >
              <input
                required
                autoFocus
                type="number"
                step="0.001"
                min="0"
                value={countForm.counted}
                onChange={(e) =>
                  setCountForm({ ...countForm, counted: e.target.value })
                }
                className={inputClass}
                dir="ltr"
              />
              <p className="text-[11px] text-teal-700/60 dark:text-teal-300/60 mt-1">
                {t.inventory?.difference || "Difference"}:{" "}
                <b>
                  {Number(countForm.counted || 0) -
                    countForm.item.quantity_on_hand}{" "}
                  {countForm.item.unit || ""}
                </b>
                .{" "}
                {t.inventory?.differenceHint ||
                  "Positive = extra found, negative = usage/waste."}
              </p>
            </Field>
            <Footer
              onClose={() => setCountForm(null)}
              saving={saving}
              t={t}
              submitLabel={t.inventory?.saveCount || "Save count"}
            />
          </form>
        </Modal>
      )}

      {historyFor && (
        <Modal
          title={`${t.inventory?.historyTitle || "Movements"} — ${historyFor.name}`}
          dir={dir}
          onClose={() => setHistoryFor(null)}
          saving={false}
        >
          {history.length === 0 ? (
            <p className="text-sm text-teal-700/70 dark:text-teal-300/70 py-4 text-center">
              {t.inventory?.noMovements || "No movements yet."}
            </p>
          ) : (
            <div className="max-h-96 overflow-y-auto divide-y divide-teal-100 dark:divide-teal-800">
              {history.map((txn) => (
                <div
                  key={txn.id}
                  className="py-2 flex items-center justify-between text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-teal-900 dark:text-teal-100">
                      {changeTypeLabel(txn.change_type, t)}
                      {txn.reference_order_id && (
                        <span className="text-[11px] ms-1 text-teal-600/70">
                          {t.inventory?.orderBadge || "(order)"}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-teal-600/70 dark:text-teal-400/70">
                      {new Date(txn.created_at).toLocaleString()}
                      {txn.created_by_name && ` · ${txn.created_by_name}`}
                    </div>
                  </div>
                  <div
                    className={`font-mono font-semibold ${
                      txn.quantity_change < 0
                        ? "text-red-600"
                        : "text-emerald-600"
                    }`}
                  >
                    {txn.quantity_change > 0 ? "+" : ""}
                    {txn.quantity_change} {txn.unit || ""}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

/* ─── Small components ─────────────────────────────────────── */

function StatPill({ icon, label, value, tone = null }) {
  const toneClass =
    tone === "warn"
      ? "bg-amber-500/30 ring-amber-400/40"
      : tone === "ok"
        ? "bg-emerald-500/20 ring-emerald-400/30"
        : "bg-white/15 ring-white/25";
  return (
    <div
      className={`flex items-center gap-2 rounded-2xl px-3 py-2 ring-1 backdrop-blur ${toneClass}`}
    >
      <span className="opacity-80">{icon}</span>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wide text-white/70 truncate">
          {label}
        </div>
        <div className="text-sm font-bold tabular-nums leading-tight">
          {value}
        </div>
      </div>
    </div>
  );
}

function IconButton({ icon, title, onClick, tone }) {
  const cls =
    tone === "red"
      ? "text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
      : tone === "emerald"
        ? "text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
        : tone === "teal"
          ? "text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-900/30"
          : "text-teal-700/70 dark:text-teal-300/70 hover:bg-teal-50 dark:hover:bg-teal-900/30";
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`h-8 w-8 rounded-full inline-flex items-center justify-center transition-colors ${cls}`}
    >
      {icon}
    </button>
  );
}

function Modal({ title, dir, onClose, saving, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      dir={dir}
      onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}
    >
      <div className="w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-teal-950 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-teal-100 dark:border-teal-800/60 px-5 py-3">
          <h2 className="text-base font-semibold text-teal-950 dark:text-teal-50 truncate">
            {title}
          </h2>
          <button
            onClick={onClose}
            disabled={saving}
            className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-teal-100 dark:hover:bg-teal-900 disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
    </div>
  );
}
function Footer({ onClose, saving, t, submitLabel = null }) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      <button
        type="button"
        onClick={onClose}
        disabled={saving}
        className="px-4 py-2 text-sm rounded-full border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200 disabled:opacity-50"
      >
        {t.common?.cancel || "Cancel"}
      </button>
      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm rounded-full bg-teal-600 hover:bg-teal-700 text-white font-medium disabled:opacity-50"
      >
        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {saving
          ? t.common?.saving || "Saving…"
          : submitLabel || t.common?.save || "Save"}
      </button>
    </div>
  );
}
