// app/api/owners/inventory-items/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { ownsHotel, assertWaiterManagedBranch } from "@/lib/owner-scope";

async function authorizeBranch(userId: string, branchId: string) {
  const branch = await prisma.branches.findUnique({
    where: { id: branchId },
    select: { id: true, hotel_id: true },
  });
  if (!branch) return null;
  const isOwner = await ownsHotel(userId, branch.hotel_id);
  if (isOwner) return { branch, isOwner: true };
  const managed = await assertWaiterManagedBranch(branchId, userId);
  if (!managed) return null;
  return { branch, isOwner: false };
}

// GET /api/owners/inventory-items?branch_id=...&q=...&low=1
export async function GET(request: Request) {
  const user = await getAuthUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const branchId = url.searchParams.get("branch_id");
  if (!branchId)
    return NextResponse.json({ error: "branch_id required" }, { status: 400 });

  const auth = await authorizeBranch(user.id, branchId);
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const q = url.searchParams.get("q")?.trim() || "";
  const low = url.searchParams.get("low") === "1";

  const items = await prisma.inventory_items.findMany({
    where: {
      branch_id: branchId,
      ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
    },
    orderBy: { name: "asc" },
    include: { _count: { select: { inventory_transactions: true } } },
  });

  const withFlags = items
    .map((i) => {
      const qty = i.quantity_on_hand != null ? Number(i.quantity_on_hand) : 0;
      const reorder = i.reorder_level != null ? Number(i.reorder_level) : 0;
      return {
        id: i.id,
        name: i.name,
        unit: i.unit,
        quantity_on_hand: qty,
        reorder_level: reorder,
        updated_at: i.updated_at,
        transaction_count: i._count.inventory_transactions,
        is_low: qty <= reorder,
      };
    })
    .filter((i) => !low || i.is_low);

  return NextResponse.json({ items: withFlags });
}

// POST /api/owners/inventory-items
// body: { branch_id, name, unit?, reorder_level?, opening_quantity? }
export async function POST(request: Request) {
  const user = await getAuthUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const branchId = String(body.branch_id || "");
  if (!branchId)
    return NextResponse.json({ error: "branch_id required" }, { status: 400 });

  const auth = await authorizeBranch(user.id, branchId);
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const name = String(body.name || "").trim();
  if (!name)
    return NextResponse.json({ error: "name required" }, { status: 400 });

  const unit = body.unit ? String(body.unit).trim() : null;
  const reorder = body.reorder_level != null ? Number(body.reorder_level) : 0;
  if (!Number.isFinite(reorder) || reorder < 0)
    return NextResponse.json(
      { error: "reorder_level must be ≥ 0" },
      { status: 400 },
    );

  const opening =
    body.opening_quantity != null ? Number(body.opening_quantity) : 0;
  if (!Number.isFinite(opening) || opening < 0)
    return NextResponse.json(
      { error: "opening_quantity must be ≥ 0" },
      { status: 400 },
    );

  try {
    const created = await prisma.$transaction(async (tx) => {
      const item = await tx.inventory_items.create({
        data: {
          branch_id: branchId,
          name,
          unit,
          reorder_level: reorder,
          quantity_on_hand: opening,
        },
      });
      if (opening > 0) {
        await tx.inventory_transactions.create({
          data: {
            inventory_item_id: item.id,
            change_type: "opening",
            quantity_change: opening,
            created_by: user.id,
          },
        });
      }
      return item;
    });
    return NextResponse.json({ item: created });
  } catch (err) {
    console.error("Create inventory item:", err);
    return NextResponse.json(
      { error: "Failed to create item" },
      { status: 400 },
    );
  }
}
