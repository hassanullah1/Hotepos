// components/expenses/ExpenseMobileList.jsx
import { Check, X, Wallet, Pencil, Trash2 } from "lucide-react";

export default function ExpenseMobileList({
  expenses,
  isOwner,
  onStatus,
  onEdit,
  onDelete,
  t,
}) {
  const btn = (
    label,
    Icon,
    onClick,
    color = "text-teal-700 dark:text-teal-300",
  ) => (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`p-2.5 rounded-full ${color}`}
    >
      <Icon size={18} />
    </button>
  );
  return (
    <ul className="md:hidden space-y-2.5">
      {expenses.map((e) => (
        <li
          key={e.id}
          className="rounded-2xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-teal-950/40 p-3.5"
        >
          <div className="flex justify-between gap-3">
            <span className="font-semibold text-teal-950 dark:text-white min-w-0 break-words">
              {e.title}
            </span>
            <span className="font-semibold tabular-nums text-teal-950 dark:text-white">
              {Number(e.amount).toFixed(2)}
            </span>
          </div>
          <p className="mt-1 text-xs text-teal-700/80 dark:text-teal-300/70">
            {[
              e.expense_date?.slice(0, 10),
              e.category?.name,
              isOwner && e.branch?.name,
              e.vendor_name,
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs font-medium text-teal-800 dark:text-teal-200">
              {t.expenses.statuses[e.status] || e.status}
            </span>
            <div className="flex">
              {isOwner && e.status === "pending" && (
                <>
                  {btn(
                    t.expenses.approve,
                    Check,
                    () => onStatus(e, "approved"),
                    "text-emerald-600",
                  )}
                  {btn(
                    t.expenses.reject,
                    X,
                    () => onStatus(e, "rejected"),
                    "text-red-500",
                  )}
                </>
              )}
              {isOwner &&
                e.status === "approved" &&
                btn(t.expenses.markPaid, Wallet, () => onStatus(e, "paid"))}
              {btn(t.common.edit, Pencil, () => onEdit(e))}
              {btn(t.common.delete, Trash2, () => onDelete(e), "text-red-500")}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
