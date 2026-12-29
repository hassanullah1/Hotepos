"use client";

import { useState } from "react";
import { Banknote, CreditCard, Loader2 } from "lucide-react";
import { fetchWithAuth } from "@/lib/fetchWithAuth";

/** Where the money comes from: HesabPay, a saved POS method, or cash. */
export function payMethod(order: any) {
  const saved = order.payments?.find((p: any) => p.status === "completed");
  const name: string =
    saved?.payment_methods?.name || (order.payment_reference ? "HesabPay" : "");
  if (name) return { label: name, online: /hesab/i.test(name) };
  if (order.payment_status === "paid")
    return { label: "Method not saved", online: false };
  return {
    label:
      order.order_type === "delivery" ? "Cash on delivery" : "Cash on pickup",
    online: false,
  };
}

// next step for each status: [new status, button text]
const NEXT: Record<string, [string, string]> = {
  open: ["in_progress", "Accept and prepare"],
  in_progress: ["served", "Ready / sent"],
  served: ["paid", "Complete"],
  ready: ["paid", "Complete"],
  paid: ["closed", "Close"],
};

export default function OrderOps({
  order,
  onChanged,
}: {
  order: any;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const method = payMethod(order);
  const paid = order.payment_status === "paid";
  // HesabPay orders must be paid first. Cash orders can continue.
  const waiting = method.online && !paid;
  const next = NEXT[order.status];
  const canStop = ["open", "in_progress", "served", "ready"].includes(
    order.status,
  );

  async function change(status: string) {
    if (status === "rejected" || status === "cancelled") {
      const refund = paid
        ? " The customer already paid. You must return the money."
        : "";
      const word = status === "rejected" ? "Reject" : "Cancel";
      if (!window.confirm(`${word} order ${order.order_number}?${refund}`))
        return;
    }
    if (status === "paid" && !paid) {
      if (!window.confirm("Did you receive the cash?")) return;
    }

    setBusy(true);
    setError("");
    try {
      const res = await fetchWithAuth(`/api/owners/orders/${order.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to update order");
      onChanged();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const PayIcon = method.online ? CreditCard : Banknote;
  const btn =
    "text-[11px] font-semibold px-3 py-1.5 rounded-full disabled:opacity-40 disabled:cursor-not-allowed";

  return (
    <div className="mb-3 space-y-2">
      <div className="flex items-center gap-1.5 text-[12px] font-medium text-teal-900 dark:text-teal-100">
        <PayIcon className="h-3.5 w-3.5 text-teal-500" />
        Payment: {method.label} (
        {paid ? "paid" : order.payment_status || "unpaid"})
      </div>

      {(next || canStop) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {next && (
            <button
              onClick={() => change(next[0])}
              disabled={busy || waiting}
              className={`${btn} bg-teal-600 hover:bg-teal-700 text-white`}
            >
              {next[1]}
            </button>
          )}
          {canStop && (
            <>
              <button
                onClick={() => change("rejected")}
                disabled={busy}
                className={`${btn} border border-rose-300 dark:border-rose-800 text-rose-600`}
              >
                Reject
              </button>
              <button
                onClick={() => change("cancelled")}
                disabled={busy}
                className={`${btn} border border-red-300 dark:border-red-800 text-red-600`}
              >
                Cancel
              </button>
            </>
          )}
          {busy && <Loader2 className="h-4 w-4 animate-spin text-teal-600" />}
        </div>
      )}

      {waiting && next && (
        <p className="text-[11px] text-amber-700 dark:text-amber-300">
          Waiting for HesabPay payment.
        </p>
      )}
      {error && <p className="text-[11px] text-red-600">{error}</p>}
    </div>
  );
}
