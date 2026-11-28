// lib/inventory/deductForOrder.ts
import prisma from "@/lib/prisma";

/**
 * Deducts stock for a PAID order.
 *
 * Priority:
 *   1. If the menu item has a recipe (menu_item_ingredients rows) →
 *      deduct recipe.quantity_required × line.qty for each ingredient.
 *      This works for prepared AND packaged items.
 *   2. If no recipe AND product_kind is "packaged" or "retail" →
 *      deduct 1 × line.qty, matched to an inventory item with the SAME name.
 *   3. If no recipe AND product_kind is "prepared" →
 *      SKIP. Weekly physical counting handles it.
 *
 * Ingredient matching across branches:
 *   menu_item_ingredients is hotel-wide (no branch_id). We match each
 *   ingredient to a branch inventory row by NAME + UNIT. Therefore all
 *   branches must name their inventory identically for deduction to work.
 *
 * Idempotent: if the order already has "sale" transactions, returns early.
 */
export async function deductForOrder(orderId: string, userId?: string) {
  // idempotency guard
  const existing = await prisma.inventory_transactions.findFirst({
    where: { reference_order_id: orderId, change_type: "sale" },
    select: { id: true },
  });
  if (existing) return { alreadyProcessed: true, deducted: [] as any[] };

  const order = await prisma.orders.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      branch_id: true,
      order_items: {
        select: {
          quantity: true,
          menu_items: {
            select: {
              id: true,
              name: true,
              product_kind: true,
              menu_item_ingredients: {
                select: {
                  quantity_required: true,
                  inventory_items: {
                    select: { id: true, name: true, unit: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!order) throw new Error("Order not found");

  // aggregate required ingredients
  type Need = { name: string; unit: string | null; qty: number };
  const needed = new Map<string, Need>();

  for (const line of order.order_items) {
    const mi = line.menu_items;
    if (!mi) continue;

    if (mi.menu_item_ingredients.length > 0) {
      // RULE 1: has recipe → use it
      for (const ing of mi.menu_item_ingredients) {
        const inv = ing.inventory_items;
        if (!inv) continue;
        const key = `${inv.name}::${inv.unit ?? ""}`;
        const total = Number(ing.quantity_required) * line.quantity;
        if (total <= 0) continue;
        const prev = needed.get(key);
        if (prev) prev.qty += total;
        else needed.set(key, { name: inv.name, unit: inv.unit, qty: total });
      }
    } else if (mi.product_kind === "packaged" || mi.product_kind === "retail") {
      // RULE 2: packaged/retail without recipe → 1:1 by name
      const key = `${mi.name}::`;
      const prev = needed.get(key);
      if (prev) prev.qty += line.quantity;
      else needed.set(key, { name: mi.name, unit: null, qty: line.quantity });
    } else {
      // RULE 3: prepared without recipe → skip (count handles it)
      continue;
    }
  }

  if (needed.size === 0)
    return { alreadyProcessed: false, deducted: [] as any[] };

  // find matching branch inventory rows
  const names = Array.from(
    new Set(Array.from(needed.values()).map((v) => v.name)),
  );
  const branchItems = await prisma.inventory_items.findMany({
    where: { branch_id: order.branch_id, name: { in: names } },
    select: { id: true, name: true, unit: true },
  });

  const deducted: Array<{
    name: string;
    qty: number;
    itemId: string | null;
  }> = [];

  await prisma.$transaction(async (tx) => {
    for (const info of needed.values()) {
      const match = branchItems.find(
        (b) =>
          b.name === info.name &&
          (info.unit == null ? true : (b.unit ?? null) === info.unit),
      );
      if (!match) {
        deducted.push({ name: info.name, qty: info.qty, itemId: null });
        continue;
      }
      await tx.inventory_transactions.create({
        data: {
          inventory_item_id: match.id,
          change_type: "sale",
          quantity_change: -info.qty,
          reference_order_id: order.id,
          created_by: userId ?? null,
        },
      });
      await tx.inventory_items.update({
        where: { id: match.id },
        data: {
          quantity_on_hand: { decrement: info.qty },
          updated_at: new Date(),
        },
      });
      deducted.push({ name: info.name, qty: info.qty, itemId: match.id });
    }
  });

  return { alreadyProcessed: false, deducted };
}
