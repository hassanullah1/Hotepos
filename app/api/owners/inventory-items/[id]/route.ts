// app/api/owners/inventory-items/[id]/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { ownsHotel, assertWaiterManagedBranch } from "@/lib/owner-scope";

async function loadAndAuth(userId: string, id: string) {
  const item = await prisma.inventory_items.findUnique({
    where: { id },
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
  return { item, isOwner };
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getAuthUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const loaded = await loadAndAuth(user.id, id);
  if (!loaded)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => ({}));
  const data: Record<string, unknown> = {};

  if (body.name !== undefined) {
    const n = String(body.name || "").trim();
    if (!n)
      return NextResponse.json(
        { error: "name cannot be empty" },
        { status: 400 },
      );
    data.name = n;
  }
  if (body.unit !== undefined)
    data.unit = body.unit ? String(body.unit).trim() : null;
  if (body.reorder_level !== undefined) {
    const n = Number(body.reorder_level);
    if (!Number.isFinite(n) || n < 0)
      return NextResponse.json(
        { error: "reorder_level must be ≥ 0" },
        { status: 400 },
      );
    data.reorder_level = n;
  }
  if (body.quantity_on_hand !== undefined) {
    return NextResponse.json(
      {
        error:
          "Use /api/owners/inventory-transactions to change stock — that keeps the audit trail.",
      },
      { status: 400 },
    );
  }
  if (Object.keys(data).length === 0)
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });

  data.updated_at = new Date();

  try {
    const item = await prisma.inventory_items.update({ where: { id }, data });
    return NextResponse.json({ item });
  } catch (err) {
    console.error("Update inventory item:", err);
    return NextResponse.json(
      { error: "Failed to update item" },
      { status: 400 },
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getAuthUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const loaded = await loadAndAuth(user.id, id);
  if (!loaded)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!loaded.isOwner)
    return NextResponse.json(
      { error: "Only the hotel owner can delete inventory items" },
      { status: 403 },
    );

  try {
    await prisma.inventory_items.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete inventory item:", err);
    return NextResponse.json(
      { error: "Failed to delete item" },
      { status: 400 },
    );
  }
}
