"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Banknote,
  ChevronDown,
  CreditCard,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  Printer,
  ShoppingBag,
  Truck,
} from "lucide-react";
import OrderOps, { payMethod } from "./OrderOps";

// status: [label, badge colours, side line colour]
const STATUS: Record<string, [string, string, string]> = {
  open: [
    "New",
    "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
    "border-s-sky-500",
  ],
  in_progress: [
    "Preparing",
    "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    "border-s-amber-500",
  ],
  ready: [
    "Ready",
    "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
    "border-s-teal-500",
  ],
  served: [
    "Served",
    "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
    "border-s-teal-500",
  ],
  paid: [
    "Completed",
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
    "border-s-emerald-500",
  ],
  completed: [
    "Completed",
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
    "border-s-emerald-500",
  ],
  closed: [
    "Closed",
    "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
    "border-s-gray-400",
  ],
  cancelled: [
    "Cancelled",
    "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
    "border-s-red-500",
  ],
  rejected: [
    "Rejected",
    "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
    "border-s-red-500",
  ],
};

const COLS =
  "lg:grid-cols-[1.2fr_1.5fr_1fr_1.3fr_1fr_1fr_24px] lg:items-center lg:gap-3";

export default function OrdersTable({
  orders,
  onPrint,
  onChanged,
}: {
  orders: any[];
  onPrint: (order: any) => void;
  onChanged: () => void;
}) {
  const [openId, setOpenId] = useState("");
  const pill =
    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold w-fit";
  const link =
    "inline-flex items-center gap-1.5 rounded-full border border-teal-200 dark:border-teal-800 px-3 py-1.5 text-[11px] font-semibold hover:bg-teal-50 dark:hover:bg-teal-900/40";

  return (
    <div className="space-y-2 lg:space-y-0 lg:overflow-hidden lg:rounded-2xl lg:border lg:border-teal-200 lg:dark:border-teal-800">
      <div
        className={`hidden lg:grid ${COLS} bg-teal-600 px-4 py-3 text-xs font-semibold text-white`}
      >
        <span>Order</span>
        <span>Customer</span>
        <span>Type</span>
        <span>Payment</span>
        <span>Status</span>
        <span className="text-end">Total</span>
        <span />
      </div>

      {orders.map((o) => {
        const d = o.online_details || {};
        const name = d.contact_name || o.buyers?.full_name || "Guest";
        const phone = d.contact_phone || o.buyers?.phone || "";
        const [label, colors, line] = STATUS[o.status] || STATUS.open;
        const method = payMethod(o);
        const PayIcon = method.online ? CreditCard : Banknote;
        const delivery = o.order_type === "delivery";
        const TypeIcon = delivery ? Truck : ShoppingBag;
        const address = [d.delivery_address, d.delivery_city]
          .filter(Boolean)
          .join(", ");
        const place =
          d.delivery_lat != null && d.delivery_lng != null
            ? `${d.delivery_lat},${d.delivery_lng}`
            : encodeURIComponent(address);
        const open = openId === o.id;

        return (
          <div
            key={o.id}
            className={`overflow-hidden rounded-2xl border border-s-4 ${line} border-teal-100 dark:border-teal-800 bg-white dark:bg-teal-950/60 text-teal-950 dark:text-teal-50 lg:rounded-none lg:border-x-0 lg:border-t-0 lg:border-s-4`}
          >
            <button
              onClick={() => setOpenId(open ? "" : o.id)}
              aria-expanded={open}
              className={`grid w-full grid-cols-2 gap-2 p-4 text-start text-sm transition-colors hover:bg-teal-50 dark:hover:bg-teal-900/30 ${COLS} lg:py-3`}
            >
              <span>
                <span className="block font-mono text-xs font-bold">
                  {o.order_number}
                </span>
                <span className="text-[11px] opacity-60">
                  {new Date(o.created_at).toLocaleString()}
                </span>
              </span>
              <span className="flex min-w-0 items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-600 font-bold text-white">
                  {name.charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{name}</span>
                  <span dir="ltr" className="block text-[11px] opacity-60">
                    {phone}
                  </span>
                </span>
              </span>
              <span className="flex items-center gap-1.5">
                <TypeIcon className="h-4 w-4 text-teal-500" />
                {delivery ? "Delivery" : "Pickup"}
              </span>
              <span className="flex items-center gap-1.5">
                <PayIcon className="h-4 w-4 shrink-0 text-teal-500" />
                <span>
                  <span className="block text-xs">{method.label}</span>
                  <span
                    className={`text-[11px] font-bold ${o.payment_status === "paid" ? "text-emerald-600" : "text-amber-600"}`}
                  >
                    {o.payment_status || "unpaid"}
                  </span>
                </span>
              </span>
              <span className={`${pill} ${colors}`}>
                {o.status === "open" && (
                  <span className="h-2 w-2 rounded-full bg-sky-500 animate-pulse" />
                )}
                {label}
              </span>
              <span className="font-bold tabular-nums lg:text-end">
                {Number(o.total_amount).toFixed(2)}{" "}
                <span className="text-[10px] opacity-60">
                  {o.branches?.currency || "AFN"}
                </span>
              </span>
              <ChevronDown
                className={`h-5 w-5 justify-self-end transition-transform ${open ? "rotate-180" : ""}`}
              />
            </button>

            {open && (
              <div className="grid gap-4 border-t border-teal-100 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-900/20 p-4 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-semibold opacity-60">
                    Items from {o.branches?.name || "restaurant"}
                  </p>
                  {o.order_items?.map((i: any) => (
                    <div
                      key={i.id}
                      className="flex justify-between gap-3 py-1 text-sm"
                    >
                      <span>
                        {i.quantity} × {i.menu_items?.name || "Item"}
                      </span>
                      <span className="tabular-nums">
                        {Number(i.line_total).toFixed(2)}
                      </span>
                    </div>
                  ))}
                  {delivery && address && (
                    <p className="mt-3 text-sm">{address}</p>
                  )}
                  {d.delivery_notes && (
                    <p className="text-xs italic opacity-70">
                      {d.delivery_notes}
                    </p>
                  )}
                  {o.buyers?.email && (
                    <p dir="ltr" className="text-xs opacity-60">
                      {o.buyers.email}
                    </p>
                  )}
                </div>

                <div>
                  <OrderOps order={o} onChanged={onChanged} />
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => onPrint(o)} className={link}>
                      <Printer className="h-3.5 w-3.5" /> Print
                    </button>
                    {phone && (
                      <a href={`tel:${phone}`} className={link}>
                        <Phone className="h-3.5 w-3.5" /> Call
                      </a>
                    )}
                    {delivery && place && (
                      <>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${place}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={link}
                        >
                          <MapPin className="h-3.5 w-3.5" /> Map
                        </a>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${place}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={link}
                        >
                          <Navigation className="h-3.5 w-3.5" /> Directions
                        </a>
                      </>
                    )}
                    {o.public_token && (
                      <Link
                        href={`/order/track/${o.public_token}`}
                        target="_blank"
                        className={link}
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> View order
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
