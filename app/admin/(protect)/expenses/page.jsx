"use client";
// app/expenses/page.js  (change this line if your folder is different)

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Pencil,
  Trash2,
  Check,
  X,
  Wallet,
  Settings2,
  Plus,
  Search,
  Receipt,
} from "lucide-react";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { useAdminPreferences } from "@/providers/AdminPreferencesProvider";
import ExpenseInsights, {
  localDay,
} from "@/components/expenses/ExpenseInsights";
import ExpenseExport from "@/components/expenses/ExpenseExport";

const STATUSES = ["pending", "approved", "rejected", "paid"];
const BADGE = {
  pending:
    "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
  approved:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
  rejected: "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400",
  paid: "bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-400",
};
const EMPTY_FORM = {
  id: null,
  title: "",
  description: "",
  amount: "",
  category_id: "",
  payment_method_id: "",
  vendor_name: "",
  expense_date: "",
  is_recurring: false,
  recurrence_interval: "monthly",
  branch_id: "",
};

const line = "border border-teal-200 dark:border-teal-800";
const ink = "text-teal-950 dark:text-white";
const soft = "text-teal-700/80 dark:text-teal-300/70";
const field = `w-full min-w-0 ${line} rounded-xl px-3.5 py-2.5 text-sm bg-white dark:bg-teal-900/40 ${ink} focus:outline-none focus:ring-2 focus:ring-teal-400`;
const pill = `${line} rounded-full px-3.5 py-2 text-sm bg-white dark:bg-teal-950 ${ink} focus:outline-none focus:ring-2 focus:ring-teal-400`;
const ghost = `${line} rounded-full px-4 py-2 text-sm text-teal-800 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900/50`;
const primary =
  "rounded-full bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-sm font-medium disabled:opacity-50";
const overlay =
  "fixed inset-0 bg-teal-950/40 backdrop-blur-sm flex items-center justify-center p-4 z-50";
const modal =
  "bg-white dark:bg-teal-950 rounded-2xl p-4 sm:p-6 w-full space-y-3 max-h-[90vh] overflow-y-auto shadow-xl";

function IconButton({
  label,
  icon: Icon,
  color = "text-teal-700 dark:text-teal-300",
  ...props
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={`p-1.5 rounded-full hover:bg-teal-100 dark:hover:bg-teal-900 disabled:opacity-50 ${color}`}
      {...props}
    >
      <Icon size={16} />
    </button>
  );
}

export default function ExpensesPage() {
  const router = useRouter();
  const { t, dir } = useAdminPreferences();
  const tx = t.expenses;

  const [me, setMe] = useState(null);
  const isOwner = me?.role === "hotel_owner";
  const isBranchManager = me?.role === "branch_manager";

  const [hotels, setHotels] = useState([]);
  const [hotelId, setHotelId] = useState("");
  // Branches remember their hotel, so old data is never used with a new hotel
  const [branchData, setBranchData] = useState({ hotelId: "", list: [] });
  const [branchFilter, setBranchFilter] = useState("");
  const branchesReady = !isOwner || branchData.hotelId === hotelId;
  const branches = branchData.hotelId === hotelId ? branchData.list : [];
  const effectiveHotelId = isOwner ? hotelId : me?.branch?.hotel_id || "";

  const [categories, setCategories] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [managerOpen, setManagerOpen] = useState(false);
  const [edits, setEdits] = useState({});
  const [busy, setBusy] = useState(false);
  const latest = useRef(0);

  // One helper for every request: handles login expiry and error messages
  async function api(url, options, fallback) {
    const res = await fetchWithAuth(url, options);
    if (res.status === 401) {
      router.push("/");
      throw new Error("Unauthorized");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || fallback);
    return data;
  }

  useEffect(() => {
    api("/api/auth/me", undefined, tx.loadUserError)
      .then((d) => setMe(d.user))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!isOwner) return;
    api("/api/owners/hotel", undefined, tx.loadHotelsError)
      .then((d) => {
        setHotels(d.hotels || []);
        setHotelId(d.selectedHotelId || d.hotels?.[0]?.id || "");
      })
      .catch((e) => setError(e.message));
  }, [isOwner]);

  useEffect(() => {
    if (!isOwner || !hotelId) return;
    let active = true;
    setBranchFilter("");
    setForm(null);
    api(`/api/branches?hotel_id=${hotelId}`, undefined, tx.loadBranchesError)
      .then((d) => active && setBranchData({ hotelId, list: d.branches || [] }))
      .catch((e) => setError(e.message));
    return () => {
      active = false;
    };
  }, [isOwner, hotelId]);

  async function loadCategories() {
    try {
      const d = await api(
        `/api/expense-categories?hotel_id=${effectiveHotelId}`,
      );
      setCategories(d.categories || []);
    } catch {
      setCategories([]);
    }
  }

  useEffect(() => {
    setCategoryFilter("");
    if (me) loadCategories();
  }, [me, effectiveHotelId]);

  const methodBranch = isBranchManager
    ? me?.branch?.id
    : form?.branch_id || branchFilter;
  useEffect(() => {
    setPaymentMethods([]);
    if (!methodBranch) return;
    let active = true;
    api(`/api/payment-methods?branch_id=${methodBranch}`)
      .then((d) => active && setPaymentMethods(d.payment_methods || []))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [methodBranch]);

  async function loadExpenses() {
    if (!me || (isOwner && !effectiveHotelId)) return;
    const id = ++latest.current; // ignore older, slower responses
    setLoading(true);
    const params = new URLSearchParams(
      Object.entries({
        hotel_id: isOwner ? effectiveHotelId : "",
        branch_id: isOwner ? branchFilter : "",
        q,
        status: statusFilter,
        category_id: categoryFilter,
        from,
        to,
      }).filter(([, v]) => v),
    );
    try {
      const d = await api(
        `/api/expenses?${params}`,
        undefined,
        tx.loadExpensesError,
      );
      if (id === latest.current) setExpenses(d.expenses || []);
    } catch (e) {
      if (id === latest.current) setError(e.message);
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(loadExpenses, 300);
    return () => clearTimeout(timer);
  }, [
    me,
    effectiveHotelId,
    branchFilter,
    q,
    statusFilter,
    categoryFilter,
    from,
    to,
  ]);

  async function createCategory() {
    if (!newCategory.trim()) return;
    try {
      const d = await api(
        "/api/expense-categories",
        {
          method: "POST",
          body: JSON.stringify({
            name: newCategory.trim(),
            hotel_id: effectiveHotelId,
          }),
        },
        tx.createCategoryError,
      );
      await loadCategories();
      setNewCategory("");
      return d.category;
    } catch (e) {
      alert(e.message);
    }
  }

  async function changeCategory(id, options, fallback) {
    setBusy(true);
    try {
      await api(`/api/expense-categories/${id}`, options, fallback);
      await loadCategories();
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  }

  function openCreate() {
    setError("");
    setAddingCategory(false);
    if (!branchesReady) return setError(tx.branchesLoading);
    if (isOwner && !branches.length) return setError(tx.noBranchesError);
    setForm({
      ...EMPTY_FORM,
      expense_date: localDay(),
      branch_id: isOwner ? branchFilter || branches[0].id : "",
    });
  }

  function openEdit(e) {
    setError("");
    setAddingCategory(false);
    setForm({
      id: e.id,
      title: e.title,
      description: e.description || "",
      amount: String(e.amount),
      category_id: e.category?.id || "",
      payment_method_id: e.payment_method?.id || "",
      vendor_name: e.vendor_name || "",
      expense_date: e.expense_date?.slice(0, 10) || "",
      is_recurring: !!e.is_recurring,
      recurrence_interval: e.recurrence_interval || "monthly",
      branch_id: e.branch?.id || "",
    });
  }

  async function save(ev) {
    ev.preventDefault();
    setError("");
    if (!form.title.trim()) return setError(tx.titleRequired);
    if (!(Number(form.amount) > 0)) return setError(tx.amountRequired);
    if (isOwner && !form.branch_id) return setError(tx.branchRequired);
    setSaving(true);
    const { id, branch_id, ...values } = form;
    const payload = {
      ...values,
      amount: Number(form.amount),
      expense_date: form.expense_date || undefined,
    };
    if (isOwner)
      Object.assign(payload, { hotel_id: effectiveHotelId, branch_id });
    try {
      await api(
        id ? `/api/expenses/${id}` : "/api/expenses",
        {
          method: id ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
        tx.saveExpenseError,
      );
      setForm(null);
      loadExpenses();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function act(e, options, fallback) {
    try {
      await api(`/api/expenses/${e.id}`, options, fallback);
      loadExpenses();
    } catch (err) {
      alert(err.message);
    }
  }
  const remove = (e) =>
    confirm(tx.confirmDelete.replace("{title}", e.title)) &&
    act(e, { method: "DELETE" }, tx.deleteExpenseError);
  const setStatus = (e, status) =>
    act(
      e,
      { method: "PATCH", body: JSON.stringify({ status }) },
      tx.statusUpdateError,
    );

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const options = (list) =>
    list.map((x) => (
      <option key={x.id} value={x.id}>
        {x.name}
      </option>
    ));

  if (!me) {
    return (
      <div className={`min-h-screen p-6 text-center text-sm ${soft}`} dir={dir}>
        {error || tx.loading}
      </div>
    );
  }

  const heads = [
    "title",
    "category",
    ...(isOwner ? ["branch"] : []),
    "amount",
    "date",
    "status",
  ];

  return (
    <div className="min-h-screen light:bg-[#F4FAF9] p-3 sm:p-6" dir={dir}>
      <div className="max-w-5xl mx-auto">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-11 w-11 shrink-0 rounded-2xl bg-teal-600 text-white flex items-center justify-center">
              <Receipt className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className={`text-2xl font-semibold ${ink}`}>{tx.title}</h1>
              {isOwner && hotels.length > 1 ? (
                <select
                  aria-label={tx.hotelLabel}
                  value={hotelId}
                  onChange={(e) => setHotelId(e.target.value)}
                  className={`${pill} !py-1 mt-1 max-w-full`}
                >
                  {options(hotels)}
                </select>
              ) : (
                <p className={`text-sm ${soft}`}>
                  {isOwner ? hotels[0]?.name : me.branch?.name}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={openCreate}
            disabled={!branchesReady}
            className={`${primary} flex items-center gap-1.5`}
          >
            <Plus className="h-4 w-4" />
            {tx.addExpense}
          </button>
        </div>

        {error && !form && (
          <div className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <ExpenseInsights
          ready={!isOwner || !!effectiveHotelId}
          filters={{
            hotel_id: isOwner ? effectiveHotelId : "",
            branch_id: isOwner ? branchFilter : "",
            category_id: categoryFilter,
            status: statusFilter,
            q,
          }}
          from={from}
          to={to}
          onRange={(a, b) => {
            setFrom(a);
            setTo(b);
          }}
          version={expenses}
          labels={tx.insights}
        />

        <ExpenseExport
          expenses={expenses}
          from={from}
          to={to}
          disabled={loading}
        />

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5 mb-5">
          {isOwner && (
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className={pill}
            >
              <option value="">{tx.allBranches}</option>
              {options(branches)}
            </select>
          )}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={pill}
          >
            <option value="">{tx.allStatuses}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {tx.statuses[s]}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1.5 min-w-0">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={`${pill} flex-1 min-w-0`}
            >
              <option value="">{tx.allCategories}</option>
              {options(categories)}
            </select>
            <IconButton
              label={tx.manage}
              icon={Settings2}
              onClick={() => setManagerOpen(true)}
            />
          </div>
          <div className="relative flex-1 sm:min-w-[180px]">
            <Search className="absolute top-1/2 -translate-y-1/2 start-3.5 h-3.5 w-3.5 text-teal-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tx.searchPlaceholder}
              className={`${pill} w-full ps-9`}
            />
          </div>
        </div>

        {loading ? (
          <div className="h-48 rounded-2xl bg-teal-100/40 dark:bg-teal-900/20 animate-pulse" />
        ) : !expenses.length ? (
          <p
            className={`py-16 text-center text-sm rounded-2xl border border-dashed border-teal-200 dark:border-teal-800 ${soft}`}
          >
            {tx.noResults}
          </p>
        ) : (
          <>
            <div className={`overflow-x-auto rounded-2xl ${line}`}>
              <table className="w-full min-w-max text-xs sm:text-sm">
                <thead>
                  <tr className="bg-teal-600 dark:bg-teal-700 text-white">
                    {heads.map((h) => (
                      <th
                        key={h}
                        className="text-start font-medium py-2 px-2.5 sm:py-3 sm:px-4"
                      >
                        {tx.columns[h]}
                      </th>
                    ))}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((e) => (
                    <tr
                      key={e.id}
                      className="border-t border-teal-100 dark:border-teal-800/50 hover:bg-teal-50 dark:hover:bg-teal-900/40 [&>td]:px-2.5 [&>td]:py-2 sm:[&>td]:px-4 sm:[&>td]:py-2.5 [&>td]:whitespace-nowrap"
                    >
                      <td className={`font-semibold ${ink}`}>
                        {e.title}
                        {e.vendor_name && (
                          <span className={`ms-2 font-normal ${soft}`}>
                            {e.vendor_name}
                          </span>
                        )}
                      </td>
                      <td className={soft}>{e.category?.name || "—"}</td>
                      {isOwner && (
                        <td className={soft}>{e.branch?.name || "—"}</td>
                      )}
                      <td className={`font-medium tabular-nums ${ink}`}>
                        {Number(e.amount).toFixed(2)}
                      </td>
                      <td className={soft}>
                        {e.expense_date?.slice(0, 10) || "—"}
                      </td>
                      <td>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${BADGE[e.status] || ""}`}
                        >
                          {tx.statuses[e.status] || e.status}
                        </span>
                      </td>
                      <td className="text-end">
                        {isOwner && e.status === "pending" && (
                          <>
                            <IconButton
                              label={tx.approve}
                              icon={Check}
                              color="text-emerald-600"
                              onClick={() => setStatus(e, "approved")}
                            />
                            <IconButton
                              label={tx.reject}
                              icon={X}
                              color="text-red-500"
                              onClick={() => setStatus(e, "rejected")}
                            />
                          </>
                        )}
                        {isOwner && e.status === "approved" && (
                          <IconButton
                            label={tx.markPaid}
                            icon={Wallet}
                            onClick={() => setStatus(e, "paid")}
                          />
                        )}
                        <IconButton
                          label={t.common.edit}
                          icon={Pencil}
                          onClick={() => openEdit(e)}
                        />
                        <IconButton
                          label={t.common.delete}
                          icon={Trash2}
                          color="text-red-500"
                          onClick={() => remove(e)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {form && (
        <div className={overlay} dir={dir}>
          <form onSubmit={save} className={`${modal} max-w-md`}>
            <h2 className={`text-lg font-semibold ${ink}`}>
              {form.id ? tx.editTitle : tx.addTitle}
            </h2>
            {error && (
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder={tx.fields.title}
                value={form.title}
                onChange={set("title")}
                className={field}
              />
              {isOwner ? (
                <select
                  required
                  disabled={!!form.id}
                  value={form.branch_id}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      branch_id: e.target.value,
                      payment_method_id: "",
                    })
                  }
                  className={field}
                >
                  <option value="">{tx.selectBranch}</option>
                  {options(branches)}
                </select>
              ) : (
                <p className={`text-xs self-center ${soft}`}>
                  {tx.branchLabel}: {me.branch?.name}
                </p>
              )}
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                placeholder={tx.fields.amount}
                value={form.amount}
                onChange={set("amount")}
                className={field}
              />
              <input
                type="date"
                value={form.expense_date}
                onChange={set("expense_date")}
                className={field}
              />
              <select
                value={addingCategory ? "__new__" : form.category_id}
                onChange={(e) => {
                  const isNew = e.target.value === "__new__";
                  setAddingCategory(isNew);
                  if (!isNew) set("category_id")(e);
                }}
                className={field}
              >
                <option value="">{tx.noCategory}</option>
                {options(categories)}
                <option value="__new__">{tx.addNewCategory}</option>
              </select>
              <select
                value={form.payment_method_id}
                onChange={set("payment_method_id")}
                className={field}
              >
                <option value="">{tx.noPaymentMethod}</option>
                {options(paymentMethods)}
              </select>
            </div>
            {addingCategory && (
              <div className="flex gap-2">
                <input
                  autoFocus
                  placeholder={tx.newCategoryPlaceholder}
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className={field}
                />
                <button
                  type="button"
                  className={ghost}
                  onClick={async () => {
                    const c = await createCategory();
                    if (!c) return;
                    setForm((f) => ({ ...f, category_id: c.id }));
                    setAddingCategory(false);
                  }}
                >
                  {t.common.add}
                </button>
              </div>
            )}
            <input
              placeholder={tx.fields.vendor}
              value={form.vendor_name}
              onChange={set("vendor_name")}
              className={field}
            />
            <textarea
              rows={2}
              placeholder={tx.fields.description}
              value={form.description}
              onChange={set("description")}
              className={field}
            />
            <label className={`flex items-center gap-2 text-sm ${ink}`}>
              <input
                type="checkbox"
                checked={form.is_recurring}
                onChange={(e) =>
                  setForm({ ...form, is_recurring: e.target.checked })
                }
              />
              {tx.recurring}
            </label>
            {form.is_recurring && (
              <select
                value={form.recurrence_interval}
                onChange={set("recurrence_interval")}
                className={field}
              >
                {["weekly", "monthly", "yearly"].map((i) => (
                  <option key={i} value={i}>
                    {tx.intervals[i]}
                  </option>
                ))}
              </select>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setForm(null);
                  setError("");
                }}
                className={ghost}
              >
                {t.common.cancel}
              </button>
              <button type="submit" disabled={saving} className={primary}>
                {saving ? t.common.saving : t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {managerOpen && (
        <div className={overlay} dir={dir}>
          <div className={`${modal} max-w-sm`}>
            <h2 className={`text-lg font-semibold ${ink}`}>
              {tx.categoriesTitle}
            </h2>
            {!categories.length && (
              <p className={`text-sm ${soft}`}>{tx.noCategoriesYet}</p>
            )}
            {categories.map((c) => (
              <div key={c.id} className="flex items-center gap-1.5">
                <input
                  value={edits[c.id] ?? c.name}
                  onChange={(e) =>
                    setEdits({ ...edits, [c.id]: e.target.value })
                  }
                  className={field}
                />
                <IconButton
                  label={t.common.save}
                  icon={Check}
                  disabled={busy}
                  onClick={() =>
                    edits[c.id]?.trim() &&
                    changeCategory(
                      c.id,
                      {
                        method: "PATCH",
                        body: JSON.stringify({ name: edits[c.id].trim() }),
                      },
                      tx.renameCategoryError,
                    )
                  }
                />
                <IconButton
                  label={tx.remove}
                  icon={Trash2}
                  color="text-red-500"
                  disabled={busy}
                  onClick={() =>
                    confirm(tx.removeCategoryConfirm) &&
                    changeCategory(
                      c.id,
                      { method: "DELETE" },
                      tx.removeCategoryError,
                    )
                  }
                />
              </div>
            ))}
            <div className="flex gap-2">
              <input
                placeholder={tx.newCategoryPlaceholder}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className={field}
              />
              <button type="button" onClick={createCategory} className={ghost}>
                {t.common.add}
              </button>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setManagerOpen(false)}
                className={ghost}
              >
                {tx.done}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
