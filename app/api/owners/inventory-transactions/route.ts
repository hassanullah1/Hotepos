// app/api/owners/inventory-transactions/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { ownsHotel, assertWaiterManagedBranch } from "@/lib/owner-scope";

const MANUAL_TYPES = [
  "purchase",
  "adjustment",
  "waste",
  "opening",
  "transfer",
] as const;
type ManualType = (typeof MANUAL_TYPES)[number];

async function authItem(userId: string, itemId: string) {
  const item = await prisma.inventory_items.findUnique({
    where: { id: itemId },
    select: {
      id: true,
      branch_id: true,
      name: true,
      branches: { select: { hotel_id: true } },
    },
  });
  if (!item) return null;
  const isOwner = await ownsHotel(userId, item.branches.hotel_id);
  if (!isOwner) {
    const managed = await assertWaiterManagedBranch(item.branch_id, userId);
    if (!managed) return null;
  }
  return item;
}

// GET /api/owners/inventory-transactions?branch_id=...&item_id=...&limit=50
export async function GET(request: Request) {
  const user = await getAuthUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const branchId = url.searchParams.get("branch_id");
  const itemId = url.searchParams.get("item_id");
  const limit = Math.min(Number(url.searchParams.get("limit")) || 50, 200);

  if (!branchId && !itemId)
    return NextResponse.json(
      { error: "branch_id or item_id required" },
      { status: 400 },
    );

  if (itemId) {
    const it = await authItem(user.id, itemId);
    if (!it) return NextResponse.json({ error: "Not found" }, { status: 404 });
  } else {
    const branch = await prisma.branches.findUnique({
      where: { id: branchId! },
      select: { hotel_id: true },
    });
    if (!branch)
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    const isOwner = await ownsHotel(user.id, branch.hotel_id);
    if (!isOwner) {
      const managed = await assertWaiterManagedBranch(branchId!, user.id);
      if (!managed)
        return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
  }

  const rows = await prisma.inventory_transactions.findMany({
    where: {
      ...(itemId ? { inventory_item_id: itemId } : {}),
      ...(branchId && !itemId
        ? { inventory_items: { branch_id: branchId } }
        : {}),
    },
    orderBy: { created_at: "desc" },
    take: limit,
    include: {
      inventory_items: { select: { id: true, name: true, unit: true } },
      users: { select: { id: true, full_name: true } },
    },
  });

  return NextResponse.json({
    transactions: rows.map((t) => ({
      id: t.id,
      item_id: t.inventory_item_id,
      item_name: t.inventory_items?.name ?? "",
      unit: t.inventory_items?.unit ?? null,
      change_type: t.change_type,
      quantity_change:
        t.quantity_change != null ? Number(t.quantity_change) : 0,
      reference_order_id: t.reference_order_id,
      created_by: t.created_by,
      created_by_name: t.users?.full_name ?? null,
      created_at: t.created_at,
    })),
  });
}

// POST /api/owners/inventory-transactions
// body:
//   purchase:     { inventory_item_id, change_type:'purchase', quantity_change: 400, expense_amount: 24000, vendor_name?, expense_category_id? }
//   adjustment:   { inventory_item_id, change_type:'adjustment', quantity_change: -30 }   ← diff (counted − current)
//   waste:        { inventory_item_id, change_type:'waste', quantity_change: -2 }
//   opening:      { inventory_item_id, change_type:'opening', quantity_change: 10 }
//   transfer:     { inventory_item_id, change_type:'transfer', quantity_change: -5 }
export async function POST(request: Request) {
  const user = await getAuthUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const itemId = String(body.inventory_item_id || "");
  const type = String(body.change_type || "") as ManualType;
  const qty = Number(body.quantity_change);

  if (!itemId)
    return NextResponse.json(
      { error: "inventory_item_id required" },
      { status: 400 },
    );
  if (!MANUAL_TYPES.includes(type))
    return NextResponse.json(
      { error: `change_type must be one of: ${MANUAL_TYPES.join(", ")}` },
      { status: 400 },
    );
  if (!Number.isFinite(qty) || qty === 0)
    return NextResponse.json(
      { error: "quantity_change must be non-zero" },
      { status: 400 },
    );
  if (type === "purchase" && qty < 0)
    return NextResponse.json(
      { error: "purchase must be positive" },
      { status: 400 },
    );
  if (type === "waste" && qty > 0)
    return NextResponse.json(
      { error: "waste must be negative" },
      { status: 400 },
    );

  const item = await prisma.inventory_items.findUnique({
    where: { id: itemId },
    select: {
      id: true,
      name: true,
      branch_id: true,
      branches: { select: { hotel_id: true } },
    },
  });
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isOwner = await ownsHotel(user.id, item.branches.hotel_id);
  if (!isOwner) {
    const managed = await assertWaiterManagedBranch(item.branch_id, user.id);
    if (!managed)
      return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // ── PURCHASE: stock + expense in one atomic transaction ──────
  if (type === "purchase") {
    const expenseAmount =
      body.expense_amount != null ? Number(body.expense_amount) : 0;
    if (!Number.isFinite(expenseAmount) || expenseAmount < 0)
      return NextResponse.json(
        { error: "expense_amount must be ≥ 0" },
        { status: 400 },
      );

    // auto-pick a sensible category for food/supply purchases
    let expenseCategoryId: string | null = body.expense_category_id || null;
    if (expenseAmount > 0 && !expenseCategoryId) {
      const cat = await prisma.expense_categories.findFirst({
        where: {
          hotel_id: item.branches.hotel_id,
          is_active: true,
          name: { in: ["Food Cost", "Supplies", "Inventory Purchase"] },
        },
        select: { id: true },
      });
      expenseCategoryId = cat?.id ?? null;
    }

    const result = await prisma.$transaction(async (tx) => {
      const txn = await tx.inventory_transactions.create({
        data: {
          inventory_item_id: itemId,
          change_type: "purchase",
          quantity_change: qty,
          created_by: user.id,
        },
      });
      const updated = await tx.inventory_items.update({
        where: { id: itemId },
        data: { quantity_on_hand: { increment: qty }, updated_at: new Date() },
        select: { id: true, quantity_on_hand: true },
      });

      let expense = null;
      if (expenseAmount > 0) {
        expense = await tx.expenses.create({
          data: {
            branch_id: item.branch_id,
            category_id: expenseCategoryId,
            title: `Purchase: ${qty} ${item.name}`,
            amount: expenseAmount,
            vendor_name: body.vendor_name || null,
            expense_date: new Date(),
            status: "paid",
            created_by: user.id,
            approved_by: user.id,
            approved_at: new Date(),
          },
        });
      }
      return { txn, updated, expense };
    });

    return NextResponse.json({
      transaction: result.txn,
      quantity_on_hand:
        result.updated.quantity_on_hand != null
          ? Number(result.updated.quantity_on_hand)
          : 0,
      expense: result.expense,
    });
  }

  // ── OTHER (adjustment / waste / opening / transfer): stock only ──
  const result = await prisma.$transaction(async (tx) => {
    const txn = await tx.inventory_transactions.create({
      data: {
        inventory_item_id: itemId,
        change_type: type,
        quantity_change: qty,
        created_by: user.id,
      },
    });
    const updated = await tx.inventory_items.update({
      where: { id: itemId },
      data: { quantity_on_hand: { increment: qty }, updated_at: new Date() },
      select: { id: true, quantity_on_hand: true },
    });
    return { txn, updated };
  });

  return NextResponse.json({
    transaction: result.txn,
    quantity_on_hand:
      result.updated.quantity_on_hand != null
        ? Number(result.updated.quantity_on_hand)
        : 0,
  });
}
