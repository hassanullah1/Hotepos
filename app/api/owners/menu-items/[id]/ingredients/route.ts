// app/api/owners/menu-items/[id]/ingredients/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { ownsHotel } from "@/lib/owner-scope";

async function loadItemForOwner(userId: string, id: string) {
  const item = await prisma.menu_items.findUnique({
    where: { id },
    select: { id: true, hotel_id: true, name: true, product_kind: true },
  });
  if (!item) return null;
  const isOwner = await ownsHotel(userId, item.hotel_id);
  if (!isOwner) return null;
  return item;
}

// GET — read the current recipe for a menu item
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getAuthUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const item = await loadItemForOwner(user.id, id);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const rows = await prisma.menu_item_ingredients.findMany({
    where: { menu_item_id: id },
    include: {
      inventory_items: { select: { id: true, name: true, unit: true } },
    },
  });

  return NextResponse.json({
    product_kind: item.product_kind,
    ingredients: rows.map((r) => ({
      inventory_item_id: r.inventory_item_id,
      name: r.inventory_items?.name ?? "",
      unit: r.inventory_items?.unit ?? null,
      quantity_required: Number(r.quantity_required),
    })),
  });
}

// PUT — replace the whole recipe
// body: { ingredients: [{ inventory_item_id, quantity_required }] }
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getAuthUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const item = await loadItemForOwner(user.id, id);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => ({}));
  const raw = Array.isArray(body.ingredients) ? body.ingredients : null;
  if (!raw)
    return NextResponse.json(
      { error: "ingredients[] required" },
      { status: 400 },
    );

  const cleaned: Array<{
    inventory_item_id: string;
    quantity_required: number;
  }> = [];
  const seen = new Set<string>();
  for (const row of raw) {
    const invId = String(row?.inventory_item_id || "");
    if (!invId) continue;
    if (seen.has(invId))
      return NextResponse.json(
        { error: "Duplicate ingredient in recipe" },
        { status: 400 },
      );
    seen.add(invId);

    const qty = Number(row?.quantity_required);
    if (!Number.isFinite(qty) || qty <= 0)
      return NextResponse.json(
        { error: "Each ingredient needs quantity_required > 0" },
        { status: 400 },
      );
    cleaned.push({ inventory_item_id: invId, quantity_required: qty });
  }

  if (cleaned.length > 0) {
    const invItems = await prisma.inventory_items.findMany({
      where: { id: { in: cleaned.map((c) => c.inventory_item_id) } },
      select: { id: true, branches: { select: { hotel_id: true } } },
    });
    if (invItems.length !== cleaned.length)
      return NextResponse.json(
        { error: "Some ingredients were not found" },
        { status: 400 },
      );
    for (const inv of invItems) {
      if (inv.branches.hotel_id !== item.hotel_id)
        return NextResponse.json(
          { error: "An ingredient belongs to a different hotel" },
          { status: 400 },
        );
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.menu_item_ingredients.deleteMany({
        where: { menu_item_id: id },
      });
      if (cleaned.length > 0) {
        await tx.menu_item_ingredients.createMany({
          data: cleaned.map((c) => ({ menu_item_id: id, ...c })),
        });
      }
    });
    return NextResponse.json({ success: true, count: cleaned.length });
  } catch (err) {
    console.error("Save recipe error:", err);
    return NextResponse.json(
      { error: "Failed to save recipe" },
      { status: 400 },
    );
  }
}
