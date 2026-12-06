// app/api/owners/orders/[id]/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { assertManagedBranch } from "@/lib/owner-scope";
import { deductForOrder } from "@/lib/inventory/deductForOrder"; // ← ADD

const ORDER_INCLUDE = {
  order_items: {
    include: { menu_items: { select: { id: true, name: true } } },
  },
  table_sessions: {
    include: {
      dining_tables: {
        select: { id: true, table_number: true, area_id: true },
      },
    },
  },
  room_stays: {
    include: {
      rooms: { select: { id: true, room_number: true, floor: true } },
      customers: { select: { id: true, full_name: true, phone: true } },
    },
  },
};

function serializeOrder(o) {
  const t = o.table_sessions?.dining_tables || null;
  const rs = o.room_stays || null;
  return {
    id: o.id,
    order_number: o.order_number,
    status: o.status,
    order_type: o.order_type,
    source: o.source || "pos",
    payment_status: o.payment_status || "unpaid",
    subtotal: Number(o.subtotal),
    discount_amount: Number(o.discount_amount),
    tax_amount: Number(o.tax_amount),
    service_charge: Number(o.service_charge),
    total_amount: Number(o.total_amount),
    notes: o.notes,
    created_at: o.created_at,
    updated_at: o.updated_at,
    table_session_id: o.table_session_id,
    room_stay_id: o.room_stay_id,
    customer_id: o.customer_id,
    table: t
      ? { id: t.id, table_number: t.table_number, area_id: t.area_id }
      : null,
    room_stay: rs
      ? {
          id: rs.id,
          room: rs.rooms
            ? {
                id: rs.rooms.id,
                room_number: rs.rooms.room_number,
                floor: rs.rooms.floor,
              }
            : null,
          customer: rs.customers
            ? {
                id: rs.customers.id,
                full_name: rs.customers.full_name,
                phone: rs.customers.phone,
              }
            : null,
          guest_name: rs.guest_name,
        }
      : null,
    items: (o.order_items || []).map((i) => ({
      id: i.id,
      menu_item_id: i.menu_item_id,
      name: i.menu_items?.name || "Item",
      quantity: i.quantity,
      unit_price: Number(i.unit_price),
      line_total: Number(i.line_total),
      notes: i.notes,
      status: i.status,
    })),
  };
}

async function loadOrderScoped(id, userId) {
  const order = await prisma.orders.findUnique({ where: { id } });
  if (!order) return null;
  const branch = await assertManagedBranch(order.branch_id, userId);
  return branch ? order : null;
}

export async function GET(request, { params }) {
  const user = await getAuthUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await loadOrderScoped(id, user.id);
  if (!existing)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const full = await prisma.orders.findUnique({
    where: { id },
    include: ORDER_INCLUDE,
  });
  return NextResponse.json({ order: serializeOrder(full) });
}

const ALLOWED = [
  "open",
  "in_progress",
  "served",
  "paid",
  "closed",
  "cancelled",
  "rejected",
];

// Statuses that "advance" the order toward serving the customer
const ADVANCING = ["in_progress", "served", "paid"];

// Terminal statuses that should free the table
const TERMINAL = ["paid", "closed", "cancelled", "rejected"];

export async function PATCH(request, { params }) {
  const user = await getAuthUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await loadOrderScoped(id, user.id);
  if (!existing)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json();
  const data = {};

  if (body.status !== undefined) {
    if (!ALLOWED.includes(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    // ── Payment gate for ONLINE orders ──
    const isOnline = existing.source === "customer" || existing.source === "qr";
    const isAdvancing = ADVANCING.includes(body.status);
    const isPaid =
      existing.payment_status === "paid" || existing.status === "paid";

    if (isOnline && isAdvancing && !isPaid) {
      return NextResponse.json(
        {
          error:
            "Customer has not paid yet — wait for payment before moving this order forward.",
        },
        { status: 400 },
      );
    }

    data.status = body.status;
  }

  if (body.notes !== undefined) data.notes = body.notes || null;

  try {
    const updated = await prisma.orders.update({
      where: { id },
      data,
      include: ORDER_INCLUDE,
    });

    // ↓ ADD: deduct inventory the FIRST time this order hits "paid"
    const becamePaid = updated.status === "paid" && existing.status !== "paid";
    if (becamePaid) {
      try {
        await deductForOrder(id, user.id);
      } catch (err) {
        // Don't fail the payment if inventory fails.
        // deductForOrder is idempotent — a retry won't double-deduct.
        console.error("Inventory deduction failed for order", id, err);
      }
    }
    // ↑ END ADD

    // Free the table when the order reaches a terminal state
    // Free the table + close the session when the order reaches a terminal state
    // (paid, closed, cancelled, rejected) — and nothing else is still open on it.
    if (updated.table_session_id && TERMINAL.includes(updated.status)) {
      const stillOpen = await prisma.orders.count({
        where: {
          table_session_id: updated.table_session_id,
          status: { in: ["open", "in_progress", "served"] },
        },
      });

      if (stillOpen === 0) {
        // 1) find the table behind the session
        const session = await prisma.table_sessions.findUnique({
          where: { id: updated.table_session_id },
          select: { table_id: true, status: true },
        });

        if (session) {
          // 2) close the session (if it isn't already)
          if (session.status === "open") {
            await prisma.table_sessions.update({
              where: { id: updated.table_session_id },
              data: { status: "closed", closed_at: new Date() },
            });
          }

          // 3) free the table  ← THE MISSING LINE
          await prisma.dining_tables.update({
            where: { id: session.table_id },
            data: { status: "available" },
          });
        }
      }
    }

    return NextResponse.json({ order: serializeOrder(updated) });
  } catch (err) {
    console.error("Update order error:", err);
    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 400 },
    );
  }
}

export async function DELETE(request, { params }) {
  const user = await getAuthUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const existing = await loadOrderScoped(id, user.id);
  if (!existing)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (existing.status === "closed" || existing.status === "paid") {
    return NextResponse.json(
      { error: "Cannot delete a closed/paid order" },
      { status: 400 },
    );
  }

  try {
    if (existing.status === "cancelled" || existing.status === "rejected") {
      await prisma.orders.delete({ where: { id } });
    } else {
      await prisma.orders.update({
        where: { id },
        data: { status: "cancelled" },
      });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete order error:", err);
    return NextResponse.json(
      { error: "Failed to delete order" },
      { status: 400 },
    );
  }
}
