"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, X, Loader2, BookOpen } from "lucide-react";
import { fetchWithAuth } from "@/lib/fetchWithAuth";

const inputClass =
  "w-full text-sm border border-teal-200 dark:border-teal-800 rounded-lg px-3 py-2 bg-white dark:bg-teal-900/40 text-teal-900 dark:text-teal-100 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500";

type IngredientRow = { inventory_item_id: string; quantity_required: string };

type RecipeModalProps = {
  menuItemId: string;
  menuItemName: string;
  productKind?: string;
  branchId: string;
  onClose: () => void;
  onSaved?: () => void;
};

export default function RecipeModal({
  menuItemId,
  menuItemName,
  productKind,
  branchId,
  onClose,
  onSaved,
}: RecipeModalProps) {
  const [available, setAvailable] = useState<any[]>([]);
  const [rows, setRows] = useState<IngredientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [invRes, recRes] = await Promise.all([
          fetchWithAuth(`/api/owners/inventory-items?branch_id=${branchId}`),
          fetchWithAuth(`/api/owners/menu-items/${menuItemId}/ingredients`),
        ]);
        const invData = await invRes.json().catch(() => ({}));
        const recData = await recRes.json().catch(() => ({}));
        setAvailable(invData.items || []);
        setRows(
          (recData.ingredients || []).map((i: any) => ({
            inventory_item_id: i.inventory_item_id,
            quantity_required: String(i.quantity_required),
          })),
        );
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [menuItemId, branchId]);

  async function save() {
    setSaving(true);
    setError("");
    try {
      const payload = {
        ingredients: rows
          .filter((r) => r.inventory_item_id && Number(r.quantity_required) > 0)
          .map((r) => ({
            inventory_item_id: r.inventory_item_id,
            quantity_required: Number(r.quantity_required),
          })),
      };
      const res = await fetchWithAuth(
        `/api/owners/menu-items/${menuItemId}/ingredients`,
        { method: "PUT", body: JSON.stringify(payload) },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      onSaved?.();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const isPackaged = productKind === "packaged" || productKind === "retail";
  const hint = isPackaged
    ? "How many units of each ingredient does ONE sale use? Usually just 1."
    : "How much of each ingredient does ONE plate use? e.g. Kabli Rice → 0.25 kg Basmati Rice.";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-teal-950 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-teal-100 dark:border-teal-800/60 px-5 py-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-teal-950 dark:text-teal-50 flex items-center gap-1.5">
              <BookOpen size={16} /> Recipe
            </h2>
            <p className="text-xs text-teal-700/70 dark:text-teal-300/70 truncate">
              {menuItemName}
              {isPackaged && (
                <span className="ms-1.5 text-[10px] uppercase font-semibold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded">
                  packaged
                </span>
              )}
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={saving}
            className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-teal-100 dark:hover:bg-teal-900 disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-5 py-4 overflow-y-auto flex-1 space-y-3">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-900 px-3 py-2 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="animate-spin text-teal-600" />
            </div>
          ) : available.length === 0 ? (
            <div className="rounded-lg border border-dashed border-teal-200 dark:border-teal-800 px-4 py-6 text-center text-sm text-teal-700/70 dark:text-teal-300/70">
              No inventory items in this branch yet.
              <br />
              Add "Basmati Rice", "Coca-Cola", etc. in <b>Inventory</b> first,
              then come back to set the recipe.
            </div>
          ) : (
            <>
              <p className="text-xs text-teal-700/70 dark:text-teal-300/70">
                {hint}
              </p>

              {rows.length === 0 && (
                <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
                  No ingredients yet. Click <b>Add ingredient</b> below.
                  {!isPackaged &&
                    " Without a recipe, this dish's stock is tracked by weekly counting only."}
                </p>
              )}

              {rows.map((row, idx) => {
                const selected = available.find(
                  (a) => a.id === row.inventory_item_id,
                );
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-[1fr_100px_32px] gap-2 items-center"
                  >
                    <select
                      value={row.inventory_item_id}
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx] = {
                          ...next[idx],
                          inventory_item_id: e.target.value,
                        };
                        setRows(next);
                      }}
                      className={inputClass}
                    >
                      <option value="">— select ingredient —</option>
                      {available.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                          {a.unit ? ` (${a.unit})` : ""} · {a.quantity_on_hand}{" "}
                          on hand
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.001"
                      min="0"
                      value={row.quantity_required}
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx] = {
                          ...next[idx],
                          quantity_required: e.target.value,
                        };
                        setRows(next);
                      }}
                      className={inputClass + " text-center"}
                      dir="ltr"
                      placeholder={selected?.unit ? selected.unit : "qty"}
                    />
                    <button
                      onClick={() => setRows(rows.filter((_, i) => i !== idx))}
                      className="p-1.5 rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                      title="Remove ingredient"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}

              <button
                onClick={() =>
                  setRows([
                    ...rows,
                    {
                      inventory_item_id: "",
                      quantity_required: isPackaged ? "1" : "",
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-sm text-teal-700 dark:text-teal-300 hover:text-teal-800 font-medium mt-1"
              >
                <Plus size={14} /> Add ingredient
              </button>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-teal-100 dark:border-teal-800/60 px-5 py-3">
          <button
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 text-sm rounded-full border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving || loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm rounded-full bg-teal-600 hover:bg-teal-700 text-white font-medium disabled:opacity-50"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {saving ? "Saving…" : "Save recipe"}
          </button>
        </div>
      </div>
    </div>
  );
}
